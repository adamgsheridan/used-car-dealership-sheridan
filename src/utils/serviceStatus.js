// The stages a service request moves through, in order.
export const SERVICE_STATUSES = ['submitted', 'in_progress', 'completed', 'cancelled'];

const LABELS = {
    submitted: 'Submitted',
    in_progress: 'In Progress',
    completed: 'Completed',
    cancelled: 'Cancelled'
};

export function statusLabel(status) {
    return LABELS[status] || status;
}

// Turns a route parameter into a positive integer id, or null if it isn't one.
export function parseId(value) {
    const id = Number(value);
    return Number.isInteger(id) && id > 0 ? id : null;
}
