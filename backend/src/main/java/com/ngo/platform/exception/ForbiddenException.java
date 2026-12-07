package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class ForbiddenException extends BaseApiException {
    public ForbiddenException(String message) {
        super(ApiErrorCode.FORBIDDEN, HttpStatus.FORBIDDEN, message);
    }

    public ForbiddenException(ApiErrorCode code, String message) {
        super(code, HttpStatus.FORBIDDEN, message);
    }
}
