import { Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { User } from '../models/User.js';
import { LoginSchema, RegisterSchema } from '../validators/schemas.js';
import { signToken, type AuthRequest } from '../middleware/auth.js';
import { AppError } from '../middleware/errorHandler.js';

export async function register(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = RegisterSchema.parse(req.body);
    const existing = await User.findOne({ email: data.email });
    if (existing) {
      throw new AppError('An account with this email already exists', 409);
    }

    const passwordHash = await bcrypt.hash(data.password, 10);
    const user = await User.create({
      name: data.name,
      email: data.email,
      passwordHash,
      // Public self-registration is constrained to analyst or viewer unless elevated
      role: data.role === 'viewer' ? 'viewer' : 'analyst',
    });

    const token = signToken({ id: String(user._id), email: user.email, role: user.role });

    res.status(201).json({
      token,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        preferences: user.preferences,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function login(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = LoginSchema.parse(req.body);
    const user = await User.findOne({ email: data.email });
    if (!user) {
      throw new AppError('Invalid email or password', 401);
    }

    const match = await bcrypt.compare(data.password, user.passwordHash);
    if (!match) {
      throw new AppError('Invalid email or password', 401);
    }

    const token = signToken({ id: String(user._id), email: user.email, role: user.role });

    res.json({
      token,
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        preferences: user.preferences,
      },
    });
  } catch (err) {
    next(err);
  }
}

export async function getMe(req: AuthRequest, res: Response, next: NextFunction): Promise<void> {
  try {
    if (!req.user) {
      throw new AppError('Unauthorized', 401);
    }
    const user = await User.findById(req.user.id).select('-passwordHash').lean();
    if (!user) {
      throw new AppError('User not found', 404);
    }
    res.json({
      user: {
        id: String(user._id),
        name: user.name,
        email: user.email,
        role: user.role,
        preferences: user.preferences,
      },
    });
  } catch (err) {
    next(err);
  }
}
