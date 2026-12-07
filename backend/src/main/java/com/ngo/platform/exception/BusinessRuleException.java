package com.ngo.platform.exception;

import org.springframework.http.HttpStatus;

/** A domain rule rejected the request even though the payload was syntactically valid. */
public class BusinessRuleException extends BaseApiException {
    public BusinessRuleException(String message) {
        super(ApiErrorCode.BUSINESS_RULE_VIOLATION, HttpStatus.UNPROCESSABLE_ENTITY, message);
    }

    public BusinessRuleException(ApiErrorCode code, String message) {
        super(code, HttpStatus.UNPROCESSABLE_ENTITY, message);
    }
}
