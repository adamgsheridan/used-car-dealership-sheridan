import { getAllUsers, updateUserRole } from '../models/users.js';
import { ROLES, roleLabel } from '../utils/roles.js';
import { parseId } from '../utils/serviceStatus.js';

async function renderUsers(res, { roleFilter = null, error = null } = {}) {
    const users = await getAllUsers(roleFilter);

    return res.status(error ? 400 : 200).render('dashboard/users', {
        users,
        roleFilter,
        roles: ROLES,
        roleLabel,
        error
    });
}

export async function showManageUsers(req, res, next) {
    try {
        const roleFilter = ROLES.includes(req.query.role) ? req.query.role : null;
        await renderUsers(res, { roleFilter });
    } catch (err) {
        next(err);
    }
}

export async function handleChangeRole(req, res, next) {
    try {
        const id = parseId(req.params.id);
        const { role } = req.body;

        if (!id) {
            return res.status(404).render('errors/404');
        }

        if (!ROLES.includes(role)) {
            return await renderUsers(res, { error: 'Please choose a valid role.' });
        }

        // An admin who changes their own role could lock everyone out of the
        // admin tools, so that has to be done by another admin.
        if (id === req.session.user.id) {
            return await renderUsers(res, { error: 'You cannot change your own role.' });
        }

        const updated = await updateUserRole(id, role);

        if (!updated) {
            return res.status(404).render('errors/404');
        }

        res.redirect('/dashboard/users');
    } catch (err) {
        next(err);
    }
}
