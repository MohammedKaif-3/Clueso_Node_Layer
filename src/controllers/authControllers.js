import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { Logger } from '../config/index.js';
import userModel from '../models/userModel.js';
import { sendPasswordResetOTPEmail, sendVerifyOTPEmail, sendWelcomeEmail } from '../config/nodemailer.js';


export const signup = async (req, res) => {
  const { name, email, password } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ success: false, message: "Missing details" });
  }

  const normalizedEmail = email.trim().toLowerCase();

  try {
    const existingUser = await userModel.findOne({ email: normalizedEmail });
    if (existingUser) {
      return res.status(409).json({ success: false, message: "User already exists" });
    }

    if (password.length < 8) {
      return res.status(400).json({ success: false, message: "Password must be at least 8 characters" });
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const user = new userModel({ name, email: normalizedEmail, password: hashedPassword });
    await user.save();

    const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

    res.cookie("token", token, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: process.env.NODE_ENV === "production" ? "none" : "lax",
      maxAge: 7 * 24 * 60 * 60 * 1000,
    });

    sendWelcomeEmail(user.email, user.name);

    Logger.info(`[NODE Auth Controller]: Signed Up with email: ${email}`)

    return res.status(201).json({ success: true, message: "Account created successfully" });

  } catch (err) {
    return res.status(500).json({ success: false, message: "Server error: " + err.message });
  }
};

export const login = async (req, res) => {

    const { email, password } = req.body;

    if (!email || !password) {
        return res.json({
            success: false,
            message: "Email and Password are required"
        })
    }

    try {

        const user = await userModel.findOne({ email });

        if (!user) {
            return res.json({
                success: false,
                message: "Account not found *"
            })
        }

        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.json({
                success: false,
                message: "Invalid Password"
            })
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '7d' });

        res.cookie('token', token, {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production', // Secure in Production
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax', // lax for localhost
            maxAge: 7 * 24 * 60 * 60 * 1000
        })

        Logger.info(`[NODE Auth Controller]: LoggedIn with email: ${email}`)

        return res.json({
            success: true,
            message: "Login Sucess",
        })

    } catch (err) {
        return res.json({
            success: false,
            message: err.message
        })
    }
}

export const logout = async (req, res) => {
    try {

        res.clearCookie('token', {
            httpOnly: true,
            secure: process.env.NODE_ENV === 'production',
            sameSite: process.env.NODE_ENV === 'production' ? 'none' : 'lax'
        })

        return res.json({
            success: true,
            message: "Logout Success"
        })
    } catch (err) {
        return res.json({
            success: false,
            message: err.message
        })
    }
}

export const sendVerifyOtp = async (req, res) => {
    try {
        const { userId } = req.user;

        const user = await userModel.findById(userId);
        if (!user) {
            return res.json({
                success: false,
                message: "User Not Found"
            });
        }

        if (user.isAccountVerified) {
            return res.json({
                success: false,
                message: "Account Already Verified"
            });
        }

        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const hashedOtp = await bcrypt.hash(otp, 10); // Hash the OTP before saving

        user.verifyOtp = hashedOtp;
        user.verifyOtpExpireAt = Date.now() + 24 * 60 * 60 * 1000; // OTP valid for 24 hours
        await user.save();

        // Send OTP via Email
        sendVerifyOTPEmail(user.email, otp);

        Logger.info(`[NODE Auth Controller]: Signed Up with email: ${email}`)

        return res.json({
            success: true,
            message: "Verification OTP sent to your email"
        });

    } catch (err) {
        return res.json({
            success: false,
            message: err.message
        });
    }
};

export const verifyEmail = async (req, res) => {
    try {
        const { otp } = req.body;

        const { userId } = req.user;

        if (!userId || !otp) {
            return res.json({
                success: false,
                message: "Missing Details"
            });
        }

        const user = await userModel.findById(userId);
        if (!user) {
            return res.json({
                success: false,
                message: "User Not Found"
            });
        }

        if (!user.verifyOtp) {
            return res.json({
                success: false,
                message: "No OTP Found. Please request a new one."
            });
        }

        if (user.verifyOtpExpireAt < Date.now()) {
            return res.json({
                success: false,
                message: "OTP Expired"
            });
        }

        const isOtpValid = await bcrypt.compare(otp, user.verifyOtp);
        if (!isOtpValid) {
            return res.json({
                success: false,
                message: "Invalid OTP"
            });
        }

        user.isAccountVerified = true;
        user.verifyOtp = "";
        user.verifyOtpExpireAt = null;
        await user.save();

        return res.json({
            success: true,
            message: "Email Verified Successfully"
        });

    } catch (err) {
        return res.json({
            success: false,
            message: err.message
        });
    }
};

// check if user is authenticated
export const isAuthenticated = async (req, res) => {
    try {
        return res.json({
            success: true
        })
    } catch (err) {
        return res.json({
            success: false,
            message: err.message
        })
    }
}

// Send Password Reset OTP
export const sendResetOtp = async (req, res) => {
    const { email } = req.body;

    if (!email) {
        return res.status(400).json({ success: false, message: "Email is required" });
    }

    try {
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        const otp = String(Math.floor(100000 + Math.random() * 900000));
        const hashedOtp = await bcrypt.hash(otp, 10); // Hash the OTP before storing

        user.resetOtp = hashedOtp;
        user.resetOtpExpireAt = Date.now() + 10 * 60 * 1000; // 10 minutes expiry
        await user.save();

        // Send OTP via email
        sendPasswordResetOTPEmail(user.email, otp);

        Logger.info(`[NODE Auth Controller]: Password reset OTP sent to email: ${email}`)

        return res.status(200).json({ success: true, message: "OTP sent to your Email" });

    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};

// Reset User Password
export const resetPassword = async (req, res) => {
    const { email, otp, newPassword } = req.body;

    if (!email || !otp || !newPassword) {
        return res.status(400).json({ success: false, message: "Email, OTP, and new password are required" });
    }

    try {
        const user = await userModel.findOne({ email });

        if (!user) {
            return res.status(404).json({ success: false, message: "User not found" });
        }

        if (!user.resetOtp) {
            return res.status(400).json({ success: false, message: "OTP request not found" });
        }

        if (user.resetOtpExpireAt < Date.now()) {
            return res.status(400).json({ success: false, message: "OTP has expired" });
        }

        const isOtpValid = await bcrypt.compare(otp, user.resetOtp);
        if (!isOtpValid) {
            return res.status(400).json({ success: false, message: "Invalid OTP" });
        }

        // Ensure password is strong
        if (newPassword.length < 6) {
            return res.status(400).json({ success: false, message: "Password must be at least 6 characters" });
        }

        const hashedPassword = await bcrypt.hash(newPassword, 10);
        user.password = hashedPassword;
        user.resetOtp = null;
        user.resetOtpExpireAt = null;
        await user.save();

        Logger.info(`[NODE Auth Controller]: Password has been reset of email: ${email}`)

        return res.status(200).json({ success: true, message: "Password has been reset successfully" });

    } catch (err) {
        return res.status(500).json({ success: false, message: err.message });
    }
};
