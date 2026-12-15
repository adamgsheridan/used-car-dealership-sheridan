import { createContactMessage, getAllContactMessages, setContactMessageRead } from '../models/contact.js';
import { validateContact } from '../utils/contactValidation.js';
import { parseId } from '../utils/serviceStatus.js';

export function showContactForm(req, res) {
    res.render('contact', {
        errors: [],
        success: false,
        values: { name: '', email: '', message: '' }
    });
}

export async function handleContactForm(req, res, next) {
    try {
        const { errors, data, formValues } = validateContact(req.body);

        if (errors.length > 0) {
            return res.status(400).render('contact', { errors, success: false, values: formValues });
        }

        await createContactMessage(data);

        // The form is shown empty again after a successful send.
        res.render('contact', {
            errors: [],
            success: true,
            values: { name: '', email: '', message: '' }
        });
    } catch (err) {
        next(err);
    }
}

export async function showContactMessages(req, res, next) {
    try {
        const messages = await getAllContactMessages();
        res.render('dashboard/contact-messages', { messages });
    } catch (err) {
        next(err);
    }
}

export async function handleToggleMessageRead(req, res, next) {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(404).render('errors/404');
        }

        const isRead = req.body.isRead === 'true';
        const message = await setContactMessageRead(id, isRead);

        if (!message) {
            return res.status(404).render('errors/404');
        }

        res.redirect('/dashboard/contact-messages');
    } catch (err) {
        next(err);
    }
}
