package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class BadRequestException extends BaseApiException {
    public BadRequestException(String message) {
        super(ApiErrorCode.BAD_REQUEST, HttpStatus.BAD_REQUEST, message);
    }
}
