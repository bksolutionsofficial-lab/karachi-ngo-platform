package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class ResourceNotFoundException extends BaseApiException {

    public ResourceNotFoundException(String resource, Object id) {
        super(ApiErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, resource + " not found");
    }

    public ResourceNotFoundException(String message) {
        super(ApiErrorCode.NOT_FOUND, HttpStatus.NOT_FOUND, message);
    }
}
