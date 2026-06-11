import React, { useState, useEffect } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiArrowLeft, FiEdit2, FiMail, FiPhone, FiCalendar, FiBriefcase } from "react-icons/fi";
import Navbar from "../components/Navbar";
import ContactFormModal from "../components/ContactFormModal";
import api from "../services/api";

export default function ContactDetailPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [contact, setContact] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isFormOpen, setIsFormOpen] = useState(false);

  const fetchContact = async () => {
    setIsLoading(true);
    try {
      const response = await api.get(`/api/contacts/${id}`);
      setContact(response.data);
    } catch (error) {
      console.error(error);
      toast.error("Failed to retrieve contact details.");
      navigate("/contacts");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContact();
  }, [id]);

  if (isLoading) {
    return (
      <>
        <Navbar />
        <div className="page-container">
          <div className="loading-spinner-wrapper">
            <span className="spinner spinner-large"></span>
            <p>Loading contact details...</p>
          </div>
        </div>
      </>
    );
  }

  if (!contact) return null;

  const createdDate = contact.createdAt
    ? new Date(contact.createdAt).toLocaleDateString(undefined, {
        year: "numeric",
        month: "long",
        day: "numeric"
      })
    : "N/A";

  return (
    <>
      <Navbar />
      <div className="page-container">
        <div className="detail-actions-top">
          <Link to="/contacts" className="btn-back">
            <FiArrowLeft /> Back to Contacts
          </Link>
          <button className="btn btn-secondary" onClick={() => setIsFormOpen(true)}>
            <FiEdit2 /> Edit Contact
          </button>
        </div>

        <div className="detail-card">
          <div className="detail-header">
            <div className="avatar-placeholder">
              {contact.firstName[0]}
              {contact.lastName[0]}
            </div>
            <div className="header-info">
              <h2>
                {contact.firstName} {contact.lastName}
              </h2>
              {contact.title && (
                <p className="title-text">
                  <FiBriefcase /> {contact.title}
                </p>
              )}
              <p className="date-text">
                <FiCalendar /> Added on {createdDate}
              </p>
            </div>
          </div>

          <div className="detail-sections">
            {/* Emails Section */}
            <div className="detail-section">
              <h3>Email Addresses</h3>
              {contact.emailAddresses && contact.emailAddresses.length > 0 ? (
                <ul className="detail-list">
                  {contact.emailAddresses.map((emailObj) => (
                    <li key={emailObj.id} className="detail-item">
                      <FiMail className="detail-item-icon" />
                      <div className="detail-item-content">
                        <span className="detail-item-value">{emailObj.email}</span>
                        <span className="label-badge label-badge-large">{emailObj.label}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="no-data-text">No email addresses listed.</p>
              )}
            </div>

            {/* Phones Section */}
            <div className="detail-section">
              <h3>Phone Numbers</h3>
              {contact.phoneNumbers && contact.phoneNumbers.length > 0 ? (
                <ul className="detail-list">
                  {contact.phoneNumbers.map((phoneObj) => (
                    <li key={phoneObj.id} className="detail-item">
                      <FiPhone className="detail-item-icon" />
                      <div className="detail-item-content">
                        <span className="detail-item-value">{phoneObj.number}</span>
                        <span className="label-badge label-badge-large">{phoneObj.label}</span>
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="no-data-text">No phone numbers listed.</p>
              )}
            </div>
          </div>
        </div>
      </div>

      <ContactFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        contact={contact}
        onSuccess={fetchContact}
      />
    </>
  );
}
