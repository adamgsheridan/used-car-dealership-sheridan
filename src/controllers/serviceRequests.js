import {
    createServiceRequest,
    getServiceRequestsByUserId,
    getAllServiceRequests,
    getServiceRequestById,
    updateServiceRequestStatus,
    getHistoryByRequestIds,
    getNotesByRequestId,
    addServiceRequestNote
} from '../models/serviceRequests.js';
import { getVehicles, getVehicleById } from '../models/vehicles.js';
import { SERVICE_STATUSES, statusLabel, parseId } from '../utils/serviceStatus.js';
import { cleanText } from '../utils/text.js';

const MAX_TEXT_LENGTH = 1000;

export async function showServiceRequestForm(req, res, next) {
    try {
        const vehicles = await getVehicles();
        res.render('forms/service-requests', { vehicles, error: null });
    } catch (err) {
        next(err);
    }
}

export async function handleServiceRequest(req, res, next) {
    try {
        const { vehicleId, description } = req.body;
        const userId = req.session.user.id;
        const text = cleanText(description);

        let error = null;
        let validVehicleId = null;

        if (text.length === 0) {
            error = 'Please describe the service you need.';
        } else if (text.length > MAX_TEXT_LENGTH) {
            error = `Please keep the description under ${MAX_TEXT_LENGTH} characters.`;
        } else if (vehicleId) {
            validVehicleId = parseId(vehicleId);
            if (!validVehicleId || !(await getVehicleById(validVehicleId))) {
                error = 'Please choose a vehicle from the list.';
            }
        }

        if (error) {
            const vehicles = await getVehicles();
            return res.status(400).render('forms/service-requests', { vehicles, error });
        }

        await createServiceRequest({ userId, vehicleId: validVehicleId, description: text });

        res.redirect('/dashboard/service-requests');
    } catch (err) {
        next(err);
    }
}

export async function showMyServiceRequests(req, res, next) {
    try {
        const userId = req.session.user.id;
        const requests = await getServiceRequestsByUserId(userId);
        const history = await getHistoryByRequestIds(requests.map(r => r.id));

        const historyByRequest = {};
        history.forEach(entry => {
            (historyByRequest[entry.service_request_id] ||= []).push(entry);
        });

        res.render('dashboard/service-requests', { requests, historyByRequest, statusLabel });
    } catch (err) {
        next(err);
    }
}

export async function showManageServiceRequests(req, res, next) {
    try {
        const requests = await getAllServiceRequests();
        res.render('dashboard/service-requests-admin', {
            requests,
            statuses: SERVICE_STATUSES,
            statusLabel
        });
    } catch (err) {
        next(err);
    }
}

async function renderRequestDetail(res, id, error = null) {
    const request = await getServiceRequestById(id);

    if (!request) {
        return res.status(404).render('errors/404');
    }

    const history = await getHistoryByRequestIds([id]);
    const notes = await getNotesByRequestId(id);

    return res.status(error ? 400 : 200).render('dashboard/service-request-detail', {
        request,
        history,
        notes,
        error,
        statuses: SERVICE_STATUSES,
        statusLabel
    });
}

export async function showServiceRequestDetail(req, res, next) {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(404).render('errors/404');
        }

        await renderRequestDetail(res, id);
    } catch (err) {
        next(err);
    }
}

export async function handleUpdateStatus(req, res, next) {
    try {
        const id = parseId(req.params.id);
        const { status, from } = req.body;

        if (!id) {
            return res.status(404).render('errors/404');
        }

        // The form only offers valid statuses, so anything else was tampered with.
        if (!SERVICE_STATUSES.includes(status)) {
            return res.redirect('/dashboard/service-requests-admin');
        }

        const updated = await updateServiceRequestStatus(id, status, req.session.user.id);

        if (!updated) {
            return res.status(404).render('errors/404');
        }

        res.redirect(from === 'detail'
            ? `/dashboard/service-requests-admin/${id}`
            : '/dashboard/service-requests-admin');
    } catch (err) {
        next(err);
    }
}

export async function handleAddNote(req, res, next) {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(404).render('errors/404');
        }

        const note = cleanText(req.body.note);

        if (note.length === 0) {
            return await renderRequestDetail(res, id, 'A note cannot be empty.');
        }

        if (note.length > MAX_TEXT_LENGTH) {
            return await renderRequestDetail(res, id, `Please keep notes under ${MAX_TEXT_LENGTH} characters.`);
        }

        if (!(await getServiceRequestById(id))) {
            return res.status(404).render('errors/404');
        }

        await addServiceRequestNote({ requestId: id, authorId: req.session.user.id, note });

        res.redirect(`/dashboard/service-requests-admin/${id}`);
    } catch (err) {
        next(err);
    }
}
