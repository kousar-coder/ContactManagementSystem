import React, { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import api from "../services/api";

export default function ChangePasswordModal({ isOpen, onClose }) {
  const [isSaving, setIsSaving] = useState(false);
  const { register, handleSubmit, watch, reset, formState: { errors } } = useForm();

  if (!isOpen) return null;

  const newPasswordVal = watch("newPassword");

  const onSubmit = async (data) => {
    setIsSaving(true);
    try {
      await api.post("/api/auth/change-password", {
        oldPassword: data.oldPassword,
        newPassword: data.newPassword
      });
      toast.success("Password updated successfully.");
      reset();
      onClose();
    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.message || "Failed to change password. Make sure your current password is correct.";
      toast.error(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-container modal-small">
        <div className="modal-header">
          <h3>Change Password</h3>
          <button className="modal-close-btn" onClick={onClose} disabled={isSaving}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="modal-body">
            <div className="form-group">
              <label htmlFor="oldPassword">Current Password *</label>
              <input
                id="oldPassword"
                type="password"
                placeholder="Enter current password"
                className={errors.oldPassword ? "input-error" : ""}
                {...register("oldPassword", { required: "Current password is required" })}
              />
              {errors.oldPassword && <span className="form-error">{errors.oldPassword.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="newPassword">New Password *</label>
              <input
                id="newPassword"
                type="password"
                placeholder="At least 8 characters"
                className={errors.newPassword ? "input-error" : ""}
                {...register("newPassword", {
                  required: "New password is required",
                  minLength: {
                    value: 8,
                    message: "Password must be at least 8 characters"
                  }
                })}
              />
              {errors.newPassword && <span className="form-error">{errors.newPassword.message}</span>}
            </div>

            <div className="form-group">
              <label htmlFor="confirmNewPassword">Confirm New Password *</label>
              <input
                id="confirmNewPassword"
                type="password"
                placeholder="Confirm new password"
                className={errors.confirmNewPassword ? "input-error" : ""}
                {...register("confirmNewPassword", {
                  required: "Please confirm your new password",
                  validate: (value) =>
                    value === newPasswordVal || "Passwords do not match"
                })}
              />
              {errors.confirmNewPassword && (
                <span className="form-error">{errors.confirmNewPassword.message}</span>
              )}
            </div>
          </div>

          <div className="modal-footer">
            <button
              type="button"
              className="btn btn-secondary"
              onClick={onClose}
              disabled={isSaving}
            >
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isSaving}>
              {isSaving ? "Saving..." : "Change Password"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
