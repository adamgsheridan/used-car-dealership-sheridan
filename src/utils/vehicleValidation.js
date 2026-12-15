import { parseId } from './serviceStatus.js';
import { cleanText } from './text.js';

const MAX_YEAR = new Date().getFullYear() + 1;

// Accepts a path to one of our own images or a full web address.
const IMAGE_URL_PATTERN = /^(\/images\/[A-Za-z0-9_\-./]+|https?:\/\/[^\s]+)$/;

export function validateImageUrl(value) {
    const url = cleanText(value);

    if (url.length === 0) {
        return { url: '', error: null };
    }

    if (url.length > 255 || url.includes('..') || !IMAGE_URL_PATTERN.test(url)) {
        return {
            url,
            error: 'Image URL must start with /images/ or http(s):// and be under 255 characters.'
        };
    }

    return { url, error: null };
}

// Checks the vehicle form. Returns the cleaned values to save, the values to
// show again in the form if something is wrong, and a list of error messages.
export function validateVehicleInput(body, validCategoryIds) {
    const errors = [];

    const make = cleanText(body.make);
    const model = cleanText(body.model);
    const description = cleanText(body.description);
    const yearText = cleanText(body.year);
    const priceText = cleanText(body.price);
    const mileageText = cleanText(body.mileage);

    if (make.length === 0 || make.length > 50) {
        errors.push('Make is required and must be 50 characters or fewer.');
    }

    if (model.length === 0 || model.length > 50) {
        errors.push('Model is required and must be 50 characters or fewer.');
    }

    const year = Number(yearText);
    if (yearText === '' || !Number.isInteger(year) || year < 1900 || year > MAX_YEAR) {
        errors.push(`Year must be a whole number between 1900 and ${MAX_YEAR}.`);
    }

    const price = Number(priceText);
    const hasTooManyDecimals = /\.\d{3,}$/.test(priceText);
    if (priceText === '' || !Number.isFinite(price) || price < 0 || price > 99999999.99 || hasTooManyDecimals) {
        errors.push('Price must be a number from 0 to 99,999,999.99 with at most two decimal places.');
    }

    const mileage = mileageText === '' ? 0 : Number(mileageText);
    if (!Number.isInteger(mileage) || mileage < 0 || mileage > 2000000) {
        errors.push('Mileage must be a whole number between 0 and 2,000,000.');
    }

    if (description.length > 2000) {
        errors.push('Description must be 2000 characters or fewer.');
    }

    let categoryId = null;
    const categoryText = cleanText(body.categoryId);
    if (categoryText) {
        categoryId = parseId(categoryText);
        if (!categoryId || !validCategoryIds.includes(categoryId)) {
            errors.push('Please choose a category from the list.');
            categoryId = null;
        }
    }

    const image = validateImageUrl(body.imageUrl);
    if (image.error) {
        errors.push(image.error);
    }

    return {
        errors,
        data: {
            make, model, year, price, mileage, description, categoryId,
            isAvailable: body.isAvailable === 'on',
            imageUrl: image.url
        },
        // What to put back in the form so the user does not lose their input.
        formValues: {
            make,
            model,
            year: yearText,
            price: priceText,
            mileage: mileageText,
            description,
            categoryId: categoryText,
            isAvailable: body.isAvailable === 'on',
            imageUrl: image.url
        }
    };
}
