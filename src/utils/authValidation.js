import { cleanText } from './text.js';

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MAX_EMAIL_LENGTH = 100;
const MAX_NAME_LENGTH = 50;
const MIN_PASSWORD_LENGTH = 8;
const MAX_PASSWORD_BYTES = 72; // bcrypt ignores everything after 72 bytes

export function normalizeEmail(value) {
    return cleanText(value).toLowerCase();
}

export function isValidEmail(email) {
    return email.length <= MAX_EMAIL_LENGTH && EMAIL_PATTERN.test(email);
}

export function validateSignup(body) {
    const errors = [];

    const firstName = cleanText(body.firstName);
    const lastName = cleanText(body.lastName);
    const email = normalizeEmail(body.email);
    // Passwords are used exactly as typed, so they are not trimmed or cleaned.
    const password = typeof body.password === 'string' ? body.password : '';

    if (firstName.length === 0 || firstName.length > MAX_NAME_LENGTH) {
        errors.push(`First name is required and must be ${MAX_NAME_LENGTH} characters or fewer.`);
    }

    if (lastName.length === 0 || lastName.length > MAX_NAME_LENGTH) {
        errors.push(`Last name is required and must be ${MAX_NAME_LENGTH} characters or fewer.`);
    }

    if (!isValidEmail(email)) {
        errors.push('Please enter a valid email address (100 characters or fewer).');
    }

    if (password.length < MIN_PASSWORD_LENGTH
        || Buffer.byteLength(password) > MAX_PASSWORD_BYTES
        || !/[A-Za-z]/.test(password)
        || !/[0-9]/.test(password)) {
        errors.push(`Password must be ${MIN_PASSWORD_LENGTH} to ${MAX_PASSWORD_BYTES} characters and include a letter and a number.`);
    }

    return {
        errors,
        data: { firstName, lastName, email, password },
        formValues: { firstName, lastName, email }
    };
}
