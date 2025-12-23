import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
    name: {
        type: String,
        required: true,
    },

    email: {
        type: String,
        required: true,
        unique: true,
    },

    // Only required for local/email signup
    password: {
        type: String,
        default: '', // allow blank if Google OAuth user
    },

    // OAuth-specific
    googleId: {
        type: String,
        unique: true,
        sparse: true, // Allows multiple nulls
    },

    // Account verification for email signup
    verifyOtp: {
        type: String,
        default: '',
    },
    verifyOtpExpireAt: {
        type: Number,
        default: 0,
    },
    isAccountVerified: {
        type: Boolean,
        default: false,
    },

    // Password reset
    resetOtp: {
        type: String,
        default: '',
    },
    resetOtpExpireAt: {
        type: Number,
        default: 0,
    },
}, { timestamps: true }); // Add createdAt and updatedAt

const userModel = mongoose.models.User || mongoose.model('User', userSchema);
export default userModel;