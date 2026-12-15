import { getFeaturedVehicles, getAllCategories } from '../models/vehicles.js';

export async function showHome(req, res, next) {
    try {
        const vehicles = await getFeaturedVehicles();
        const categories = await getAllCategories();

        res.render('home', { vehicles, categories });
    } catch (err) {
        next(err);
    }
}

export function showAbout(req, res) {
    res.render('about');
}

export function showContact(req, res) {
    res.render('contact');
}