import { cleanText } from './text.js';
import { normalizeEmail, isValidEmail } from './authValidation.js';

const MAX_NAME_LENGTH = 100;
const MAX_MESSAGE_LENGTH = 2000;

export function validateContact(body) {
    const errors = [];

    const name = cleanText(body.name);
    const email = normalizeEmail(body.email);
    const message = cleanText(body.message);

    if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
        errors.push(`Name is required and must be ${MAX_NAME_LENGTH} characters or fewer.`);
    }

    if (!isValidEmail(email)) {
        errors.push('Please enter a valid email address (100 characters or fewer).');
    }

    if (message.length === 0) {
        errors.push('Please write a message.');
    } else if (message.length > MAX_MESSAGE_LENGTH) {
        errors.push(`Messages must be ${MAX_MESSAGE_LENGTH} characters or fewer.`);
    }

    return {
        errors,
        data: { name, email, message },
        formValues: { name, email, message }
    };
}
