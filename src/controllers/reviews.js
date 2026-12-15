import { createReview, getReviewById, updateReview, deleteReview, getAllReviews } from '../models/reviews.js';
import { getVehicleById } from '../models/vehicles.js';
import { renderVehicleDetail } from './vehicles.js';
import { parseId } from '../utils/serviceStatus.js';
import { validateReviewInput } from '../utils/reviewValidation.js';

export async function submitReview(req, res, next) {
    try {
        const vehicleId = parseId(req.params.id);
        const vehicle = vehicleId ? await getVehicleById(vehicleId) : null;

        if (!vehicle) {
            return res.status(404).render('errors/404');
        }

        const { errors, data, formValues } = validateReviewInput(req.body);

        if (errors.length > 0) {
            return await renderVehicleDetail(res, vehicleId, {
                error: errors.join(' '),
                reviewValues: formValues
            });
        }

        await createReview({ userId: req.session.user.id, vehicleId, rating: data.rating, comment: data.comment });

        res.redirect(`/vehicle/${vehicleId}`);
    } catch (err) {
        next(err);
    }
}

// Finds the review named in the address and checks that it belongs to the
// vehicle in the address and to the logged-in user. Sends the error response
// and returns null if not.
async function findOwnReview(req, res) {
    const vehicleId = parseId(req.params.id);
    const reviewId = parseId(req.params.reviewId);
    const review = reviewId ? await getReviewById(reviewId) : null;

    if (!vehicleId || !review || review.vehicle_id !== vehicleId) {
        res.status(404).render('errors/404');
        return null;
    }

    if (review.user_id !== req.session.user.id) {
        res.status(403).render('errors/403');
        return null;
    }

    return review;
}

async function renderEditReview(res, review, { values, errors = [] }) {
    const vehicle = await getVehicleById(review.vehicle_id);

    return res.status(errors.length > 0 ? 400 : 200).render('forms/edit-review', {
        review,
        vehicle,
        values,
        errors
    });
}

export async function showEditReviewForm(req, res, next) {
    try {
        const review = await findOwnReview(req, res);
        if (!review) return;

        await renderEditReview(res, review, {
            values: { rating: String(review.rating), comment: review.comment }
        });
    } catch (err) {
        next(err);
    }
}

export async function handleEditReview(req, res, next) {
    try {
        const review = await findOwnReview(req, res);
        if (!review) return;

        const { errors, data, formValues } = validateReviewInput(req.body);

        if (errors.length > 0) {
            return await renderEditReview(res, review, { values: formValues, errors });
        }

        await updateReview(review.id, data);

        res.redirect(`/vehicle/${review.vehicle_id}`);
    } catch (err) {
        next(err);
    }
}

export async function removeReview(req, res, next) {
    try {
        const vehicleId = parseId(req.params.id);
        const reviewId = parseId(req.params.reviewId);
        const review = reviewId ? await getReviewById(reviewId) : null;

        if (!vehicleId || !review || review.vehicle_id !== vehicleId) {
            return res.status(404).render('errors/404');
        }

        if (review.user_id !== req.session.user.id && req.session.user.role !== 'admin') {
            return res.status(403).render('errors/403');
        }

        await deleteReview(reviewId);

        res.redirect(`/vehicle/${vehicleId}`);
    } catch (err) {
        next(err);
    }
}

export async function showModerateReviews(req, res, next) {
    try {
        const reviews = await getAllReviews();
        res.render('dashboard/reviews', { reviews });
    } catch (err) {
        next(err);
    }
}

export async function moderateDeleteReview(req, res, next) {
    try {
        const reviewId = parseId(req.params.reviewId);

        if (!reviewId || !(await getReviewById(reviewId))) {
            return res.status(404).render('errors/404');
        }

        await deleteReview(reviewId);
        res.redirect('/dashboard/reviews');
    } catch (err) {
        next(err);
    }
}
