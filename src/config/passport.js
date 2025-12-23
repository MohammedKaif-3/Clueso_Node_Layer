import passport from 'passport';
import { Strategy as GoogleStrategy } from 'passport-google-oauth20';
import userModel from '../models/userModel.js';
import dotenv from 'dotenv';
import { sendWelcomeEmail } from './nodemailer.js';
dotenv.config();

passport.use(
    new GoogleStrategy(
        {
            clientID: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET,
            callbackURL: "http://localhost:3001/api/google/callback",
        },
        async (accessToken, refreshToken, profile, done) => {
            try {
                const email = profile.emails[0].value.toLowerCase();

                // First, try to find user by googleId
                let user = await userModel.findOne({ googleId: profile.id });

                if (!user) {
                    // If not found by googleId, try finding by email
                    user = await userModel.findOne({ email });

                    if (user) {
                        // User exists, but wasn't linked to Google — link it now
                        user.name = profile.displayName,
                        user.googleId = profile.id;
                        user.isAccountVerified = true;
                        await user.save();
                    } else {
                        // New user, create it
                        user = await userModel.create({
                            name: profile.displayName,
                            email,
                            googleId: profile.id,
                            isAccountVerified: true,
                        });
                        sendWelcomeEmail(user.email, user.name);
                    }
                }

                return done(null, user);
            } catch (err) {
                return done(err, null);
            }
        }
    )

);
