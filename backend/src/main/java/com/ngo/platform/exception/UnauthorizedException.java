package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class UnauthorizedException extends BaseApiException {
    public UnauthorizedException(ApiErrorCode code, String message) {
        super(code, HttpStatus.UNAUTHORIZED, message);
    }

    public UnauthorizedException(String message) {
        super(ApiErrorCode.UNAUTHORIZED, HttpStatus.UNAUTHORIZED, message);
    }
}
