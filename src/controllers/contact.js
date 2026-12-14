import { createContactMessage, getAllContactMessages, setContactMessageRead } from '../models/contact.js';

export function showContactForm(req, res) {
    res.render('contact', {error: null, success: false });
}

export async function handleContactForm(req, res, next) {
    try {
        const { name, email, message } = req.body;

        if (!name || !email || !message || message.trim().length === 0) {
            return res.render('contact', {error: 'All fields are required.', success: false });
        }

        await createContactMessage({ name, email, message: message.trim() });

        res.render('contact', { error: null, success: true });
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
        const id = Number(req.params.id);
        if (!Number.isInteger(id)) {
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
