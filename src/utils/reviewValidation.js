import { cleanText } from './text.js';

const MAX_COMMENT_LENGTH = 1000;

// Checks the review form. Returns the cleaned values to save, the values to
// show again in the form if something is wrong, and a list of error messages.
export function validateReviewInput(body) {
    const errors = [];

    const ratingText = cleanText(body.rating);
    const comment = cleanText(body.comment);
    const rating = Number(ratingText);

    if (!/^[1-5]$/.test(ratingText)) {
        errors.push('Please choose a rating from 1 to 5.');
    }

    if (comment.length === 0) {
        errors.push('Please write a comment.');
    } else if (comment.length > MAX_COMMENT_LENGTH) {
        errors.push(`Comments must be ${MAX_COMMENT_LENGTH} characters or fewer.`);
    }

    return {
        errors,
        data: { rating, comment },
        formValues: { rating: ratingText || '5', comment }
    };
}
