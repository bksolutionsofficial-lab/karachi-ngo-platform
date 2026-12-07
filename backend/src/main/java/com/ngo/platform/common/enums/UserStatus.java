package com.ngo.platform.common.enums;

public enum UserStatus {
    /** Invited or created but has not activated an account yet. */
    PENDING,
    ACTIVE,
    /** Deliberately switched off by an administrator. */
    INACTIVE,
    /** Disabled for policy or security reasons. */
    SUSPENDED;

    public boolean canAuthenticate() {
        return this == ACTIVE;
    }
}
