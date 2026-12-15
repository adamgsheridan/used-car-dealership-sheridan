export const ROLES = ['customer', 'employee', 'admin'];

const LABELS = {
    customer: 'Customer',
    employee: 'Employee',
    admin: 'Owner (Admin)'
};

export function roleLabel(role) {
    return LABELS[role] || role;
}
