import {
    getVehicles,
    getAllCategories,
    getVehicleById,
    getImagesByVehicleId,
    createVehicle,
    updateVehicle,
    deleteVehicle,
    addVehicleImage,
    deleteVehicleImage,
    setPrimaryVehicleImage
} from '../models/vehicles.js';
import { getReviewsByVehicleId } from '../models/reviews.js';
import { parseId } from '../utils/serviceStatus.js';
import { cleanText } from '../utils/text.js';
import { validateVehicleInput, validateImageUrl } from '../utils/vehicleValidation.js';

export async function showInventory(req, res, next) {
    try {
        // Anything that is not a single clean name (such as a repeated ?category=a&category=b) is ignored.
        const category = cleanText(req.query.category) || undefined;
        const vehicles = await getVehicles(category);
        const categories = await getAllCategories();

        res.render('inventory', {
            vehicles,
            categories,
            selectedCategory: category || null
        });
    } catch (err) {
        next(err);
    }
}

// Shows a vehicle's page. Used by the page itself and by the review forms,
// which show it again with an error and the visitor's text if they mistype.
export async function renderVehicleDetail(res, id, { error = null, reviewValues = null } = {}) {
    const vehicle = await getVehicleById(id);

    if (!vehicle) {
        return res.status(404).render('errors/404');
    }

    const images = await getImagesByVehicleId(id);
    const reviews = await getReviewsByVehicleId(id);

    return res.status(error ? 400 : 200).render('vehicle-details', {
        vehicle,
        images,
        reviews,
        error,
        reviewValues: reviewValues || { rating: '5', comment: '' }
    });
}

export async function showVehicleDetail(req, res, next) {
    try {
        const id = parseId(req.params.id);

        if (!id) {
            return res.status(404).render('errors/404');
        }

        await renderVehicleDetail(res, id);
    } catch (err) {
        next(err);
    }
}

export async function showManageVehicles(req, res, next) {
    try {
        const vehicles = await getVehicles();
        res.render('dashboard/vehicles', { vehicles });
    } catch (err) {
        next(err);
    }
}

// The values the vehicle form shows, taken from a saved vehicle.
function formValuesFromVehicle(vehicle) {
    return {
        make: vehicle.make,
        model: vehicle.model,
        year: vehicle.year,
        price: vehicle.price,
        mileage: vehicle.mileage,
        description: vehicle.description || '',
        categoryId: vehicle.category_id || '',
        isAvailable: vehicle.is_available,
        imageUrl: ''
    };
}

async function renderEditForm(res, vehicle, { values, errors = [], imageError = null }) {
    const categories = await getAllCategories();
    const images = await getImagesByVehicleId(vehicle.id);
    const status = errors.length > 0 || imageError ? 400 : 200;

    return res.status(status).render('dashboard/edit-vehicle', {
        vehicle,
        values,
        categories,
        images,
        errors,
        imageError
    });
}

export async function showEditVehicleForm(req, res, next) {
    try {
        const id = parseId(req.params.id);
        const vehicle = id ? await getVehicleById(id) : null;

        if (!vehicle) {
            return res.status(404).render('errors/404');
        }

        await renderEditForm(res, vehicle, { values: formValuesFromVehicle(vehicle) });
    } catch (err) {
        next(err);
    }
}

export async function handleEditVehicle(req, res, next) {
    try {
        const id = parseId(req.params.id);
        const vehicle = id ? await getVehicleById(id) : null;

        if (!vehicle) {
            return res.status(404).render('errors/404');
        }

        const categories = await getAllCategories();
        const { errors, data, formValues } = validateVehicleInput(req.body, categories.map(c => c.id));

        if (errors.length > 0) {
            return await renderEditForm(res, vehicle, { values: formValues, errors });
        }

        await updateVehicle(id, data);

        res.redirect('/dashboard/vehicles');
    } catch (err) {
        next(err);
    }
}

export async function showNewVehicleForm(req, res, next) {
    try {
        const categories = await getAllCategories();

        res.render('dashboard/new-vehicle', {
            categories,
            errors: [],
            values: {
                make: '', model: '', year: '', price: '', mileage: '',
                description: '', categoryId: '', isAvailable: true, imageUrl: ''
            }
        });
    } catch (err) {
        next(err);
    }
}

export async function handleCreateVehicle(req, res, next) {
    try {
        const categories = await getAllCategories();
        const { errors, data, formValues } = validateVehicleInput(req.body, categories.map(c => c.id));

        if (errors.length > 0) {
            return res.status(400).render('dashboard/new-vehicle', {
                categories,
                errors,
                values: formValues
            });
        }

        await createVehicle(data);

        res.redirect('/dashboard/vehicles');
    } catch (err) {
        next(err);
    }
}

export async function handleDeleteVehicle(req, res, next) {
    try {
        const id = parseId(req.params.id);

        if (!id || !(await deleteVehicle(id))) {
            return res.status(404).render('errors/404');
        }

        res.redirect('/dashboard/vehicles');
    } catch (err) {
        next(err);
    }
}

export async function handleAddImage(req, res, next) {
    try {
        const id = parseId(req.params.id);
        const vehicle = id ? await getVehicleById(id) : null;

        if (!vehicle) {
            return res.status(404).render('errors/404');
        }

        const { url, error } = validateImageUrl(req.body.imageUrl);

        if (error || url.length === 0) {
            return await renderEditForm(res, vehicle, {
                values: formValuesFromVehicle(vehicle),
                imageError: error || 'Please enter an image URL.'
            });
        }

        await addVehicleImage(id, url);

        res.redirect(`/dashboard/vehicles/${id}/edit`);
    } catch (err) {
        next(err);
    }
}

export async function handleDeleteImage(req, res, next) {
    try {
        const id = parseId(req.params.id);
        const imageId = parseId(req.params.imageId);

        if (!id || !imageId || !(await deleteVehicleImage(id, imageId))) {
            return res.status(404).render('errors/404');
        }

        res.redirect(`/dashboard/vehicles/${id}/edit`);
    } catch (err) {
        next(err);
    }
}

export async function handleSetPrimaryImage(req, res, next) {
    try {
        const id = parseId(req.params.id);
        const imageId = parseId(req.params.imageId);

        if (!id || !imageId || !(await setPrimaryVehicleImage(id, imageId))) {
            return res.status(404).render('errors/404');
        }

        res.redirect(`/dashboard/vehicles/${id}/edit`);
    } catch (err) {
        next(err);
    }
}
