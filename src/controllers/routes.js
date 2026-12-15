import express from 'express';
import { showHome, showFinancing, showTradein, showAbout } from './pages.js';
import {
    showInventory, showVehicleDetail, showManageVehicles, showEditVehicleForm, handleEditVehicle,
    showNewVehicleForm, handleCreateVehicle, handleDeleteVehicle,
    handleAddImage, handleDeleteImage, handleSetPrimaryImage
} from './vehicles.js';
import {
    showManageCategories, handleCreateCategory, handleRenameCategory, handleDeleteCategory
} from './categories.js';
import { showSignupForm, handleSignup, showLoginForm, handleLogin, handleLogout } from './auth.js';
import { submitReview, removeReview, showEditReviewForm, handleEditReview } from './reviews.js';
import { isLoggedIn, isEmployee, isAdmin } from '../middleware/auth.js';
import { rateLimit } from '../middleware/rateLimit.js';
import { showServiceRequestForm, handleServiceRequest, showMyServiceRequests, showManageServiceRequests, handleUpdateStatus, showServiceRequestDetail, handleAddNote } from './serviceRequests.js';
import { showManageUsers, handleChangeRole } from './users.js';
import { showContactForm, handleContactForm, showContactMessages, handleToggleMessageRead } from './contact.js';
import { showDashboardHome } from './dashboard.js';
import { showModerateReviews, moderateDeleteReview } from './reviews.js';

const router = express.Router();

const MINUTE = 60 * 1000;
const loginLimiter = rateLimit({ windowMs: 15 * MINUTE, max: 20 });
const signupLimiter = rateLimit({ windowMs: 60 * MINUTE, max: 10 });
const contactLimiter = rateLimit({ windowMs: 60 * MINUTE, max: 10 });

router.get('/', showHome);
router.get('/inventory', showInventory);
router.get('/financing', showFinancing);
router.get('/tradein', showTradein);
router.get('/about', showAbout);
router.get('/signup', showSignupForm);
router.post('/signup', signupLimiter, handleSignup);
router.get('/login', showLoginForm);
router.post('/login', loginLimiter, handleLogin);
router.post('/logout', handleLogout);
router.get('/vehicle/:id', showVehicleDetail);
router.post('/vehicle/:id/reviews', isLoggedIn, submitReview);
router.get('/vehicle/:id/reviews/:reviewId/edit', isLoggedIn, showEditReviewForm);
router.post('/vehicle/:id/reviews/:reviewId/edit', isLoggedIn, handleEditReview);
router.post('/vehicle/:id/reviews/:reviewId/delete', isLoggedIn, removeReview);
router.get('/service-requests', isLoggedIn, showServiceRequestForm);
router.post('/service-requests', isLoggedIn, handleServiceRequest);
router.get('/dashboard/service-requests', isLoggedIn, showMyServiceRequests);
router.get('/contact', showContactForm);
router.post('/contact', contactLimiter, handleContactForm);
router.get('/dashboard', isEmployee, showDashboardHome);
router.get('/dashboard/vehicles', isEmployee, showManageVehicles);
router.get('/dashboard/vehicles/new', isAdmin, showNewVehicleForm);
router.post('/dashboard/vehicles', isAdmin, handleCreateVehicle);
router.get('/dashboard/vehicles/:id/edit', isEmployee, showEditVehicleForm);
router.post('/dashboard/vehicles/:id/edit', isEmployee, handleEditVehicle);
router.post('/dashboard/vehicles/:id/delete', isAdmin, handleDeleteVehicle);
router.post('/dashboard/vehicles/:id/images', isAdmin, handleAddImage);
router.post('/dashboard/vehicles/:id/images/:imageId/delete', isAdmin, handleDeleteImage);
router.post('/dashboard/vehicles/:id/images/:imageId/primary', isAdmin, handleSetPrimaryImage);
router.get('/dashboard/users', isAdmin, showManageUsers);
router.post('/dashboard/users/:id/role', isAdmin, handleChangeRole);
router.get('/dashboard/categories', isAdmin, showManageCategories);
router.post('/dashboard/categories', isAdmin, handleCreateCategory);
router.post('/dashboard/categories/:id/edit', isAdmin, handleRenameCategory);
router.post('/dashboard/categories/:id/delete', isAdmin, handleDeleteCategory);
router.get('/dashboard/reviews', isEmployee, showModerateReviews);
router.post('/dashboard/reviews/:reviewId/delete', isEmployee, moderateDeleteReview);
router.get('/dashboard/service-requests-admin', isEmployee, showManageServiceRequests);
router.get('/dashboard/service-requests-admin/:id', isEmployee, showServiceRequestDetail);
router.post('/dashboard/service-requests-admin/:id/status', isEmployee, handleUpdateStatus);
router.post('/dashboard/service-requests-admin/:id/notes', isEmployee, handleAddNote);
router.get('/dashboard/contact-messages', isEmployee, showContactMessages);
router.post('/dashboard/contact-messages/:id/read', isEmployee, handleToggleMessageRead);

export default router;