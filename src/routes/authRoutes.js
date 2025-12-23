import express from 'express';
import { isAuthenticated, login, logout, resetPassword, sendResetOtp, sendVerifyOtp, signup, verifyEmail } from '../controllers/authControllers.js';
import userAuth from '../middlewares/userAuth.js';
import passport from 'passport';
import jwt from 'jsonwebtoken';

const authRouter = express.Router();

authRouter.get(
  '/google',
  passport.authenticate('google', {
    scope: ['profile', 'email'],
    session: false, // ✅ disable session storage
  })
);

// Step 2: Google callback
authRouter.get(
  '/google/callback',
  passport.authenticate('google', { session: false }),
  (req, res) => {
    const token = jwt.sign({ id: req.user._id }, process.env.JWT_SECRET, {
      expiresIn: '7d',
    });

    // Set cookie
    res.cookie('token', token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === 'production',
      sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax',
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    // Redirect to frontend
    res.redirect('http://localhost:3000/dashboard');
  }
);

authRouter.post('/signup', signup);
authRouter.post('/login', login);
authRouter.post('/logout', logout);
authRouter.post('/send-reset-otp', sendResetOtp);
authRouter.post('/reset-password', resetPassword);
authRouter.post('/send-verify-otp', userAuth, sendVerifyOtp);
authRouter.post('/verify-email', userAuth, verifyEmail);
authRouter.get('/is-auth', userAuth, isAuthenticated);


export default authRouter;