package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class ConflictException extends BaseApiException {
    public ConflictException(String message) {
        super(ApiErrorCode.CONFLICT, HttpStatus.CONFLICT, message);
    }
}
