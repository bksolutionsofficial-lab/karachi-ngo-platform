package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class ReauthenticationRequiredException extends BaseApiException {
    public ReauthenticationRequiredException(String message) {
        super(ApiErrorCode.REAUTHENTICATION_REQUIRED, HttpStatus.FORBIDDEN, message);
    }
}
