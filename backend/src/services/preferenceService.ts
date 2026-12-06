import { User, type UserPreferences } from '../models/User.js';
import { AppError } from '../middleware/errorHandler.js';

export async function getUserPreferences(userId: string): Promise<UserPreferences> {
  const user = await User.findById(userId).select('preferences').lean();
  if (!user) {
    throw new AppError('User not found', 404);
  }
  return user.preferences;
}

export async function updateUserPreferences(
  userId: string,
  updates: Partial<UserPreferences>
): Promise<UserPreferences> {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', 404);
  }

  const current = user.preferences || ({} as UserPreferences);
  user.preferences = {
    theme: updates.theme ?? current.theme ?? 'dark',
    reducedMotion: updates.reducedMotion ?? current.reducedMotion ?? false,
    highContrast: updates.highContrast ?? current.highContrast ?? false,
    largerText: updates.largerText ?? current.largerText ?? false,
    adaptiveMode: updates.adaptiveMode ?? current.adaptiveMode ?? true,
    defaultLayoutMode: updates.defaultLayoutMode ?? current.defaultLayoutMode ?? 'overview',
    pinnedWidgets: updates.pinnedWidgets ?? current.pinnedWidgets ?? [],
    hiddenWidgets: updates.hiddenWidgets ?? current.hiddenWidgets ?? [],
    widgetOrder: updates.widgetOrder ?? current.widgetOrder ?? [],
    widgetSizes: updates.widgetSizes ?? current.widgetSizes ?? {},
  };

  await user.save();
  return user.preferences;
}
