package com.ngo.platform.exception;

import com.ngo.platform.config.AppProperties;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.ConstraintViolationException;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.orm.ObjectOptimisticLockingFailureException;
import org.springframework.security.access.AccessDeniedException;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.security.authentication.DisabledException;
import org.springframework.security.authentication.LockedException;
import org.springframework.security.core.AuthenticationException;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.MissingServletRequestParameterException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;
import org.springframework.web.multipart.support.MissingServletRequestPartException;
import org.springframework.web.servlet.NoHandlerFoundException;

/**
 * Translates exceptions into a single stable error contract.
 *
 * <p>Internal messages are never leaked: unexpected exceptions are logged with a generated
 * trace id and the caller receives a generic message plus that id.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    private static final Logger log = LoggerFactory.getLogger(GlobalExceptionHandler.class);

    private final AppProperties properties;

    public GlobalExceptionHandler(AppProperties properties) {
        this.properties = properties;
    }

    public record FieldErrorDetail(String field, String message) {
    }

    public record ErrorResponse(
            Instant timestamp,
            int status,
            String error,
            String message,
            String path,
            List<FieldErrorDetail> fieldErrors,
            String traceId) {

        static ErrorResponse of(HttpStatus status, ApiErrorCode code, String message, String path,
                                List<FieldErrorDetail> details, String traceId) {
            return new ErrorResponse(Instant.now(), status.value(), code.name(), message, path,
                    details == null || details.isEmpty() ? null : details, traceId);
        }
    }

    @ExceptionHandler(BaseApiException.class)
    public ResponseEntity<ErrorResponse> handleApiException(BaseApiException ex, HttpServletRequest request) {
        String traceId = newTraceId();
        if (ex.getStatus().is5xxServerError()) {
            log.error("[{}] {}", traceId, ex.getMessage(), ex);
        } else {
            log.debug("[{}] {} -> {}", traceId, request.getRequestURI(), ex.getErrorCode());
        }
        return ResponseEntity.status(ex.getStatus()).body(ErrorResponse.of(
                ex.getStatus(), ex.getErrorCode(), ex.getMessage(), request.getRequestURI(), null, traceId));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<ErrorResponse> handleValidation(MethodArgumentNotValidException ex,
                                                         HttpServletRequest request) {
        List<FieldErrorDetail> details = new ArrayList<>();
        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            details.add(new FieldErrorDetail(error.getField(), error.getDefaultMessage()));
        }
        ex.getBindingResult().getGlobalErrors().forEach(error ->
                details.add(new FieldErrorDetail(error.getObjectName(), error.getDefaultMessage())));
        return ResponseEntity.badRequest().body(ErrorResponse.of(HttpStatus.BAD_REQUEST,
                ApiErrorCode.VALIDATION_ERROR, "Request validation failed", request.getRequestURI(),
                details, newTraceId()));
    }

    @ExceptionHandler(ConstraintViolationException.class)
    public ResponseEntity<ErrorResponse> handleConstraintViolation(ConstraintViolationException ex,
                                                                  HttpServletRequest request) {
        List<FieldErrorDetail> details = ex.getConstraintViolations().stream()
                .map(v -> new FieldErrorDetail(v.getPropertyPath().toString(), v.getMessage()))
                .toList();
        return ResponseEntity.badRequest().body(ErrorResponse.of(HttpStatus.BAD_REQUEST,
                ApiErrorCode.VALIDATION_ERROR, "Request validation failed", request.getRequestURI(),
                details, newTraceId()));
    }

    /**
     * A rule the service layer refused, expressed as a message for the caller.
     *
     * <p>Without this, {@code IllegalArgumentException} falls through to Spring's default
     * handling and the client sees a 500 with no explanation — so "this is the only hero
     * slide, add another first" arrives as an internal server error, and the admin form
     * reports "something went wrong" for a rule it should explain. A rejected request is
     * 400, not 500.
     */
    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<ErrorResponse> handleIllegalArgument(IllegalArgumentException ex,
                                                               HttpServletRequest request) {
        return ResponseEntity.badRequest().body(ErrorResponse.of(HttpStatus.BAD_REQUEST,
                ApiErrorCode.BAD_REQUEST, ex.getMessage(), request.getRequestURI(), null,
                newTraceId()));
    }

    @ExceptionHandler(HttpMessageNotReadableException.class)
    public ResponseEntity<ErrorResponse> handleUnreadable(HttpMessageNotReadableException ex,
                                                          HttpServletRequest request) {
        return ResponseEntity.badRequest().body(ErrorResponse.of(HttpStatus.BAD_REQUEST,
                ApiErrorCode.BAD_REQUEST, "Malformed request body", request.getRequestURI(), null,
                newTraceId()));
    }

    @ExceptionHandler({MissingServletRequestParameterException.class, MissingServletRequestPartException.class,
            MethodArgumentTypeMismatchException.class})
    public ResponseEntity<ErrorResponse> handleMissingParameter(Exception ex, HttpServletRequest request) {
        return ResponseEntity.badRequest().body(ErrorResponse.of(HttpStatus.BAD_REQUEST,
                ApiErrorCode.BAD_REQUEST, "Invalid or missing request parameter", request.getRequestURI(),
                null, newTraceId()));
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    public ResponseEntity<ErrorResponse> handleMaxUpload(MaxUploadSizeExceededException ex,
                                                         HttpServletRequest request) {
        long maxBytes = properties.storage().maxUploadBytes();
        return ResponseEntity.status(HttpStatus.PAYLOAD_TOO_LARGE).body(ErrorResponse.of(
                HttpStatus.PAYLOAD_TOO_LARGE, ApiErrorCode.FILE_TOO_LARGE,
                "Uploaded file exceeds the " + (maxBytes / (1024 * 1024)) + " MB limit",
                request.getRequestURI(), null, newTraceId()));
    }

    @ExceptionHandler(AccessDeniedException.class)
    public ResponseEntity<ErrorResponse> handleAccessDenied(AccessDeniedException ex, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ErrorResponse.of(HttpStatus.FORBIDDEN,
                ApiErrorCode.FORBIDDEN, "You do not have permission to perform this action",
                request.getRequestURI(), null, newTraceId()));
    }

    @ExceptionHandler(BadCredentialsException.class)
    public ResponseEntity<ErrorResponse> handleBadCredentials(BadCredentialsException ex,
                                                             HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ErrorResponse.of(HttpStatus.UNAUTHORIZED,
                ApiErrorCode.INVALID_CREDENTIALS, "Invalid email or password", request.getRequestURI(),
                null, newTraceId()));
    }

    @ExceptionHandler(LockedException.class)
    public ResponseEntity<ErrorResponse> handleLocked(LockedException ex, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.LOCKED).body(ErrorResponse.of(HttpStatus.LOCKED,
                ApiErrorCode.ACCOUNT_LOCKED, "This account is temporarily locked", request.getRequestURI(),
                null, newTraceId()));
    }

    @ExceptionHandler(DisabledException.class)
    public ResponseEntity<ErrorResponse> handleDisabled(DisabledException ex, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(ErrorResponse.of(HttpStatus.FORBIDDEN,
                ApiErrorCode.ACCOUNT_DISABLED, "This account is not active", request.getRequestURI(),
                null, newTraceId()));
    }

    @ExceptionHandler(AuthenticationException.class)
    public ResponseEntity<ErrorResponse> handleAuth(AuthenticationException ex, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(ErrorResponse.of(HttpStatus.UNAUTHORIZED,
                ApiErrorCode.UNAUTHORIZED, "Authentication required", request.getRequestURI(), null,
                newTraceId()));
    }

    @ExceptionHandler(ObjectOptimisticLockingFailureException.class)
    public ResponseEntity<ErrorResponse> handleOptimisticLock(ObjectOptimisticLockingFailureException ex,
                                                             HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ErrorResponse.of(HttpStatus.CONFLICT,
                ApiErrorCode.CONFLICT, "The record was modified by another user. Reload and try again.",
                request.getRequestURI(), null, newTraceId()));
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    public ResponseEntity<ErrorResponse> handleIntegrity(DataIntegrityViolationException ex,
                                                         HttpServletRequest request) {
        String traceId = newTraceId();
        log.warn("[{}] Data integrity violation on {}: {}", traceId, request.getRequestURI(),
                ex.getMostSpecificCause().getMessage());
        return ResponseEntity.status(HttpStatus.CONFLICT).body(ErrorResponse.of(HttpStatus.CONFLICT,
                ApiErrorCode.CONFLICT, "This operation conflicts with existing data",
                request.getRequestURI(), null, traceId));
    }

    @ExceptionHandler(NoHandlerFoundException.class)
    public ResponseEntity<ErrorResponse> handleNoHandler(NoHandlerFoundException ex, HttpServletRequest request) {
        return ResponseEntity.status(HttpStatus.NOT_FOUND).body(ErrorResponse.of(HttpStatus.NOT_FOUND,
                ApiErrorCode.NOT_FOUND, "Resource not found", request.getRequestURI(), null, newTraceId()));
    }

    @ExceptionHandler(Exception.class)
    public ResponseEntity<ErrorResponse> handleUnexpected(Exception ex, HttpServletRequest request) {
        String traceId = newTraceId();
        log.error("[{}] Unhandled exception on {} {}", traceId, request.getMethod(), request.getRequestURI(), ex);
        return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR).body(ErrorResponse.of(
                HttpStatus.INTERNAL_SERVER_ERROR, ApiErrorCode.INTERNAL_ERROR,
                "An unexpected error occurred. Reference: " + traceId, request.getRequestURI(), null, traceId));
    }

    private static String newTraceId() {
        return UUID.randomUUID().toString().substring(0, 8);
    }
}
