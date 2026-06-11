import React, { useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { toast } from "react-toastify";
import { FiPlus, FiTrash2 } from "react-icons/fi";
import api from "../services/api";

export default function ContactFormModal({ isOpen, onClose, contact, onSuccess }) {
  const [isSaving, setIsSaving] = useState(false);
  const isEditMode = !!contact;

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors }
  } = useForm({
    defaultValues: {
      firstName: "",
      lastName: "",
      title: "",
      emailAddresses: [{ email: "", label: "PERSONAL" }],
      phoneNumbers: [{ number: "", label: "PERSONAL" }]
    }
  });

  const {
    fields: emailFields,
    append: appendEmail,
    remove: removeEmail
  } = useFieldArray({
    control,
    name: "emailAddresses"
  });

  const {
    fields: phoneFields,
    append: appendPhone,
    remove: removePhone
  } = useFieldArray({
    control,
    name: "phoneNumbers"
  });

  useEffect(() => {
    if (isOpen) {
      if (contact) {
        reset({
          firstName: contact.firstName || "",
          lastName: contact.lastName || "",
          title: contact.title || "",
          emailAddresses: contact.emailAddresses && contact.emailAddresses.length > 0
            ? contact.emailAddresses.map(e => ({ email: e.email, label: e.label }))
            : [{ email: "", label: "PERSONAL" }],
          phoneNumbers: contact.phoneNumbers && contact.phoneNumbers.length > 0
            ? contact.phoneNumbers.map(p => ({ number: p.number, label: p.label }))
            : [{ number: "", label: "PERSONAL" }]
        });
      } else {
        reset({
          firstName: "",
          lastName: "",
          title: "",
          emailAddresses: [{ email: "", label: "PERSONAL" }],
          phoneNumbers: [{ number: "", label: "PERSONAL" }]
        });
      }
    }
  }, [contact, reset, isOpen]);

  if (!isOpen) return null;

  const onSubmit = async (data) => {
    setIsSaving(true);
    try {
      if (isEditMode) {
        await api.put(`/api/contacts/${contact.id}`, data);
        toast.success("Contact updated successfully.");
      } else {
        await api.post("/api/contacts", data);
        toast.success("Contact created successfully.");
      }
      onSuccess();
      onClose();
    } catch (error) {
      console.error(error);
      const errMsg = error.response?.data?.message || "Failed to save contact.";
      toast.error(errMsg);
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div className="modal-backdrop">
      <div className="modal-container modal-large">
        <div className="modal-header">
          <h3>{isEditMode ? "Edit Contact" : "Create New Contact"}</h3>
          <button className="modal-close-btn" onClick={onClose} disabled={isSaving}>
            &times;
          </button>
        </div>

        <form onSubmit={handleSubmit(onSubmit)}>
          <div className="modal-body">
            {/* Primary Details */}
            <div className="form-row">
              <div className="form-group col">
                <label htmlFor="firstName">First Name *</label>
                <input
                  id="firstName"
                  type="text"
                  placeholder="First name"
                  className={errors.firstName ? "input-error" : ""}
                  {...register("firstName", { required: "First name is required" })}
                />
                {errors.firstName && <span className="form-error">{errors.firstName.message}</span>}
              </div>

              <div className="form-group col">
                <label htmlFor="lastName">Last Name *</label>
                <input
                  id="lastName"
                  type="text"
                  placeholder="Last name"
                  className={errors.lastName ? "input-error" : ""}
                  {...register("lastName", { required: "Last name is required" })}
                />
                {errors.lastName && <span className="form-error">{errors.lastName.message}</span>}
              </div>
            </div>

            <div className="form-group">
              <label htmlFor="title">Job Title</label>
              <input
                id="title"
                type="text"
                placeholder="Software Engineer, Manager, etc."
                {...register("title")}
              />
            </div>

            <hr className="divider" />

            {/* Email Addresses */}
            <div className="dynamic-section">
              <div className="section-header">
                <h4>Email Addresses</h4>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => appendEmail({ email: "", label: "PERSONAL" })}
                  disabled={isSaving}
                >
                  <FiPlus /> Add Email
                </button>
              </div>

              {emailFields.map((field, index) => (
                <div key={field.id} className="dynamic-row">
                  <div className="form-group flex-grow">
                    <input
                      type="email"
                      placeholder="email@example.com"
                      className={errors.emailAddresses?.[index]?.email ? "input-error" : ""}
                      {...register(`emailAddresses.${index}.email`, {
                        required: "Email is required",
                        pattern: {
                          value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                          message: "Invalid email"
                        }
                      })}
                    />
                    {errors.emailAddresses?.[index]?.email && (
                      <span className="form-error">
                        {errors.emailAddresses[index].email.message}
                      </span>
                    )}
                  </div>

                  <div className="form-group width-medium">
                    <select {...register(`emailAddresses.${index}.label`)}>
                      <option value="PERSONAL">Personal</option>
                      <option value="WORK">Work</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="btn btn-icon btn-danger-outline"
                    onClick={() => removeEmail(index)}
                    disabled={emailFields.length <= 1 || isSaving}
                    title="Remove Email"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              ))}
            </div>

            <hr className="divider" />

            {/* Phone Numbers */}
            <div className="dynamic-section">
              <div className="section-header">
                <h4>Phone Numbers</h4>
                <button
                  type="button"
                  className="btn btn-secondary btn-sm"
                  onClick={() => appendPhone({ number: "", label: "PERSONAL" })}
                  disabled={isSaving}
                >
                  <FiPlus /> Add Phone
                </button>
              </div>

              {phoneFields.map((field, index) => (
                <div key={field.id} className="dynamic-row">
                  <div className="form-group flex-grow">
                    <input
                      type="tel"
                      placeholder="Phone number"
                      className={errors.phoneNumbers?.[index]?.number ? "input-error" : ""}
                      {...register(`phoneNumbers.${index}.number`, {
                        required: "Phone number is required"
                      })}
                    />
                    {errors.phoneNumbers?.[index]?.number && (
                      <span className="form-error">
                        {errors.phoneNumbers[index].number.message}
                      </span>
                    )}
                  </div>

                  <div className="form-group width-medium">
                    <select {...register(`phoneNumbers.${index}.label`)}>
                      <option value="PERSONAL">Personal</option>
                      <option value="WORK">Work</option>
                      <option value="HOME">Home</option>
                      <option value="OTHER">Other</option>
                    </select>
                  </div>

                  <button
                    type="button"
                    className="btn btn-icon btn-danger-outline"
                    onClick={() => removePhone(index)}
                    disabled={phoneFields.length <= 1 || isSaving}
                    title="Remove Phone"
                  >
                    <FiTrash2 />
                  </button>
                </div>
              ))}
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
              {isSaving ? "Saving..." : isEditMode ? "Update Contact" : "Create Contact"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
