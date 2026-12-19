package com.ngo.platform.volunteer;

import com.ngo.platform.inquiry.dto.InquiryRequest;
import com.ngo.platform.volunteer.dto.VolunteerApplicationRequest;
import jakarta.validation.ConstraintViolation;
import jakarta.validation.Validation;
import jakarta.validation.Validator;
import jakarta.validation.ValidatorFactory;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;

import java.util.Set;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class PublicPhoneValidationTest {

    private static ValidatorFactory factory;
    private static Validator validator;

    @BeforeAll
    static void setUpValidator() {
        factory = Validation.buildDefaultValidatorFactory();
        validator = factory.getValidator();
    }

    @AfterAll
    static void closeValidator() {
        factory.close();
    }

    @Test
    void contactPhoneIsOptionalButMustBeWellFormedWhenProvided() {
        assertFalse(hasPhoneViolation(validator.validate(inquiry(""))));
        assertFalse(hasPhoneViolation(validator.validate(inquiry("+92 300 0000000"))));
        assertTrue(hasPhoneViolation(validator.validate(inquiry("++++"))));
        assertTrue(hasPhoneViolation(validator.validate(inquiry("1234567890123456"))));
    }

    @Test
    void volunteerPhoneIsRequiredAndMustHaveBetweenSevenAndFifteenDigits() {
        assertTrue(hasPhoneViolation(validator.validate(volunteer(""))));
        assertFalse(hasPhoneViolation(validator.validate(volunteer("(021) 1234-5678"))));
        assertTrue(hasPhoneViolation(validator.validate(volunteer("12345"))));
    }

    private boolean hasPhoneViolation(Set<? extends ConstraintViolation<?>> violations) {
        return violations.stream()
                .anyMatch(violation -> violation.getPropertyPath().toString().equals("phone"));
    }

    private InquiryRequest inquiry(String phone) {
        return new InquiryRequest("CONTACT", "A Visitor", "visitor@example.com", phone,
                "", "Question", "Please get in touch about a programme.", "captcha");
    }

    private VolunteerApplicationRequest volunteer(String phone) {
        return new VolunteerApplicationRequest("A Volunteer", "volunteer@example.com", phone,
                "Karachi", "Teacher", "Weekends", "Teaching & tutoring",
                "I would like to support reading and maths sessions in my local community.",
                "Teaching", "captcha");
    }
}
