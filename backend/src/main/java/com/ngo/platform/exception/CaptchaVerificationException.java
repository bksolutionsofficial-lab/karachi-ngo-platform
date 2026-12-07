package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

public class CaptchaVerificationException extends BaseApiException {
    public CaptchaVerificationException(String message) {
        super(ApiErrorCode.CAPTCHA_FAILED, status(), message);
    }

    private static HttpStatus status() {
        return HttpStatus.BAD_REQUEST;
    }
}
