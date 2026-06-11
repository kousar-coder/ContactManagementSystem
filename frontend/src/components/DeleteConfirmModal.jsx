import React, { useState } from "react";
import { toast } from "react-toastify";
import api from "../services/api";

export default function DeleteConfirmModal({ isOpen, onClose, contact, onSuccess }) {
  const [isDeleting, setIsDeleting] = useState(false);

  if (!isOpen || !contact) return null;

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await api.delete(`/api/contacts/${contact.id}`);
      toast.success(`Contact "${contact.firstName} ${contact.lastName}" deleted.`);
      onSuccess();
      onClose();
    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.message || "Failed to delete contact.";
      toast.error(errMsg);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-container modal-small">
        <div className="modal-header">
          <h3>Delete Contact</h3>
          <button className="modal-close-btn" onClick={onClose} disabled={isDeleting}>
            &times;
          </button>
        </div>
        <div className="modal-body">
          <p>
            Are you sure you want to delete{" "}
            <strong>
              {contact.firstName} {contact.lastName}
            </strong>
            ? This action cannot be undone.
          </p>
        </div>
        <div className="modal-footer">
          <button
            className="btn btn-secondary"
            onClick={onClose}
            disabled={isDeleting}
          >
            Cancel
          </button>
          <button
            className="btn btn-danger"
            onClick={handleDelete}
            disabled={isDeleting}
          >
            {isDeleting ? "Deleting..." : "Delete Contact"}
          </button>
        </div>
      </div>
    </div>
  );
}
