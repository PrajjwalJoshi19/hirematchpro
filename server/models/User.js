/**
 * User.js
 *
 * Mongoose model for application users.
 *
 * Key design decisions:
 *   - password is optional (not required) to support future OAuth users
 *     who authenticate via Google and have no password
 *   - password hashing happens in a pre-save hook, not in the controller
 *   - comparePassword is an instance method on the document, keeping
 *     auth logic with the data it operates on
 *   - toJSON override strips the password from any .json() serialization,
 *     making it impossible to accidentally send password hashes to clients
 */

import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';

const UserSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true, // removes leading and trailing whitespace before saving
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },

    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,       // creates a unique index in MongoDB — duplicate emails return error
      lowercase: true,    // automatically converts to lowercase before saving
      trim: true,
      // Basic email format validation using a regex
      match: [
        /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
        'Please provide a valid email address',
      ],
    },

    password: {
      // Optional — OAuth users (Google login) will not have a password.
      // For email/password users, we validate minimum length in the controller.
      type: String,
    },
  },
  {
    // timestamps: true automatically adds createdAt and updatedAt fields.
    // Mongoose manages these — we never set them manually.
    timestamps: true,
  }
);

// ─── Pre-Save Hook: Password Hashing ──────────────────────────────────────────

/**
 * Automatically hashes the password before saving, but ONLY if:
 *   1. The password field exists (it is optional for OAuth users)
 *   2. The password field was modified in this save operation
 *
 * Using an async regular function (not arrow function) because Mongoose
 * pre-save hooks require 'this' to refer to the document being saved.
 * Arrow functions capture 'this' from the outer scope (module level = undefined).
 */
UserSchema.pre('save', async function () {
  if (!this.isModified('password') || !this.password) {
    return;
  }
  this.password = await bcrypt.hash(this.password, 12);
});


// ─── Instance Method: comparePassword ─────────────────────────────────────────

/**
 * Compares a plain text password against the stored bcrypt hash.
 * Called during login: user types password → we compare against stored hash.
 *
 * bcrypt.compare internally:
 *   1. Extracts the salt from the stored hash string
 *   2. Hashes the candidate password with that same salt
 *   3. Compares the two hashes
 *
 * @param {string} candidatePassword - Plain text password from login form
 * @returns {Promise<boolean>}       - true if match, false if wrong password
 */
UserSchema.methods.comparePassword = async function (candidatePassword) {
  // this.password is the stored bcrypt hash
  // candidatePassword is what the user typed in
  return bcrypt.compare(candidatePassword, this.password);
};

// ─── Override toJSON: Strip Password ──────────────────────────────────────────

/**
 * Overrides the default JSON serialization to remove sensitive fields.
 * When res.json(user) is called anywhere, password is automatically excluded.
 *
 * transform(doc, ret):
 *   doc = the raw Mongoose document
 *   ret = the plain JavaScript object that will be serialized
 *   We mutate ret and return it
 */
UserSchema.set('toJSON', {
  transform(doc, ret) {
    // Remove password from any JSON output — can never be accidentally sent to client
    delete ret.password;

    // __v is Mongoose's internal version key for optimistic concurrency.
    // Users do not need to see this.
    delete ret.__v;

    return ret;
  },
});

// ─── Model Export ─────────────────────────────────────────────────────────────

// mongoose.model('User', UserSchema) creates a model class bound to the 'users'
// collection in MongoDB (Mongoose pluralizes and lowercases the model name automatically).
const User = mongoose.model('User', UserSchema);

export default User;