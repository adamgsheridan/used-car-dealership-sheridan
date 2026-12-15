import {
    getCategoriesWithCounts,
    categoryNameTaken,
    createCategory,
    renameCategory,
    deleteCategory
} from '../models/categories.js';
import { parseId } from '../utils/serviceStatus.js';
import { cleanText } from '../utils/text.js';

const MAX_NAME_LENGTH = 50;

async function renderCategories(res, error = null) {
    const categories = await getCategoriesWithCounts();
    return res.status(error ? 400 : 200).render('dashboard/categories', { categories, error });
}

// Returns an error message, or null if the name is acceptable.
async function checkName(name, exceptId = null) {
    if (name.length === 0 || name.length > MAX_NAME_LENGTH) {
        return `Category names must be 1 to ${MAX_NAME_LENGTH} characters.`;
    }

    if (await categoryNameTaken(name, exceptId)) {
        return `A category named "${name}" already exists.`;
    }

    return null;
}

export async function showManageCategories(req, res, next) {
    try {
        await renderCategories(res);
    } catch (err) {
        next(err);
    }
}

export async function handleCreateCategory(req, res, next) {
    try {
        const name = cleanText(req.body.name);
        const error = await checkName(name);

        if (error) {
            return await renderCategories(res, error);
        }

        await createCategory(name);
        res.redirect('/dashboard/categories');
    } catch (err) {
        next(err);
    }
}

export async function handleRenameCategory(req, res, next) {
    try {
        const id = parseId(req.params.id);
        if (!id) {
            return res.status(404).render('errors/404');
        }

        const name = cleanText(req.body.name);
        const error = await checkName(name, id);

        if (error) {
            return await renderCategories(res, error);
        }

        const updated = await renameCategory(id, name);
        if (!updated) {
            return res.status(404).render('errors/404');
        }

        res.redirect('/dashboard/categories');
    } catch (err) {
        next(err);
    }
}

export async function handleDeleteCategory(req, res, next) {
    try {
        const id = parseId(req.params.id);
        if (!id || !(await deleteCategory(id))) {
            return res.status(404).render('errors/404');
        }

        res.redirect('/dashboard/categories');
    } catch (err) {
        next(err);
    }
}
