import React, { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiSearch, FiPlus, FiEdit2, FiTrash2, FiEye, FiChevronLeft, FiChevronRight, FiUpload, FiDownload } from "react-icons/fi";
import Navbar from "../components/Navbar";
import ContactFormModal from "../components/ContactFormModal";
import DeleteConfirmModal from "../components/DeleteConfirmModal";
import api from "../services/api";

export default function ContactListPage() {
  const [contacts, setContacts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [searchVal, setSearchVal] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isLoading, setIsLoading] = useState(true);

  // Modal states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isDeleteOpen, setIsDeleteOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);

  // Search input debounce (300ms)
  useEffect(() => {
    const handler = setTimeout(() => {
      setDebouncedSearch(searchVal);
      setPage(0); // Reset to page 0 on search
    }, 300);
    return () => clearTimeout(handler);
  }, [searchVal]);

  // Fetch contacts
  const fetchContacts = async () => {
    setIsLoading(true);
    try {
      const response = await api.get("/api/contacts", {
        params: {
          page,
          size: 10,
          search: debouncedSearch
        }
      });
      setContacts(response.data.content || []);
      setTotalPages(response.data.totalPages || 0);
    } catch (error) {
      console.error(error);
      toast.error("Failed to retrieve contacts list.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchContacts();
  }, [page, debouncedSearch]);

  const handleCreateClick = () => {
    setSelectedContact(null);
    setIsFormOpen(true);
  };

  const handleEditClick = (contact) => {
    setSelectedContact(contact);
    setIsFormOpen(true);
  };

  const handleDeleteClick = (contact) => {
    setSelectedContact(contact);
    setIsDeleteOpen(true);
  };

  const handleExportCSV = async () => {
    try {
      const response = await api.get("/api/contacts/export", {
        responseType: "blob"
      });
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement("a");
      link.href = url;
      link.setAttribute("download", "contacts.csv");
      document.body.appendChild(link);
      link.click();
      link.parentNode.removeChild(link);
      toast.success("Contacts exported successfully!");
    } catch (error) {
      console.error(error);
      toast.error("Failed to export contacts.");
    }
  };

  const handleImportCSV = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    e.target.value = "";

    const formData = new FormData();
    formData.append("file", file);

    try {
      const response = await api.post("/api/contacts/import", formData, {
        headers: {
          "Content-Type": "multipart/form-data"
        }
      });
      const { totalRows, importedSuccessfully, skippedCount, skippedReasons } = response.data;
      
      if (skippedCount > 0) {
        toast.info(
          `Imported ${importedSuccessfully} of ${totalRows} contacts (${skippedCount} skipped).`,
          { autoClose: 6000 }
        );
        if (skippedReasons && skippedReasons.length > 0) {
          console.warn("Import skips:", skippedReasons);
        }
      } else {
        toast.success(`Successfully imported all ${importedSuccessfully} contacts!`);
      }
      
      fetchContacts();
    } catch (error) {
      console.error(error);
      if (error.response && error.response.data && error.response.data.skippedReasons) {
        toast.error(`Import failed: ${error.response.data.skippedReasons.join(", ")}`);
      } else {
        toast.error("Failed to import CSV file.");
      }
    }
  };

  // Generate pagination buttons
  const renderPageNumbers = () => {
    const buttons = [];
    for (let i = 0; i < totalPages; i++) {
      buttons.push(
        <button
          key={i}
          className={`page-btn ${page === i ? "active" : ""}`}
          onClick={() => setPage(i)}
        >
          {i + 1}
        </button>
      );
    }
    return buttons;
  };

  return (
    <>
      <Navbar />
      <div className="page-container">
        <div className="page-header">
          <div>
            <h1>Contacts</h1>
            <p className="subtitle">Manage and look up your connections</p>
          </div>
          <div style={{ display: "flex", gap: "0.75rem", flexWrap: "wrap" }}>
            <button className="btn btn-secondary" onClick={handleExportCSV}>
              <FiDownload /> Export CSV
            </button>
            <button className="btn btn-secondary" onClick={() => document.getElementById("csv-file-input").click()}>
              <FiUpload /> Import CSV
            </button>
            <input
              type="file"
              id="csv-file-input"
              accept=".csv"
              style={{ display: "none" }}
              onChange={handleImportCSV}
            />
            <button className="btn btn-primary" onClick={handleCreateClick}>
              <FiPlus /> Create New Contact
            </button>
          </div>
        </div>

        {/* Search Bar */}
        <div className="search-container">
          <FiSearch className="search-icon" />
          <input
            type="text"
            placeholder="Search by first name, last name, email or phone..."
            value={searchVal}
            onChange={(e) => setSearchVal(e.target.value)}
          />
        </div>

        {/* Table / List Area */}
        {isLoading ? (
          <div className="table-skeleton-container">
            {[...Array(5)].map((_, i) => (
              <div key={i} className="skeleton-row">
                <div className="skeleton-cell w-30"></div>
                <div className="skeleton-cell w-20"></div>
                <div className="skeleton-cell w-25"></div>
                <div className="skeleton-cell w-15"></div>
                <div className="skeleton-cell w-10"></div>
              </div>
            ))}
          </div>
        ) : contacts.length === 0 ? (
          <div className="empty-state">
            <h3>No Contacts Found</h3>
            <p>
              {debouncedSearch
                ? "We couldn't find any contacts matching your search criteria."
                : "Get started by adding your first contact to the system!"}
            </p>
            {!debouncedSearch && (
              <div style={{ display: "flex", gap: "0.75rem", justifyContent: "center", marginTop: "1rem" }}>
                <button className="btn btn-primary" onClick={handleCreateClick}>
                  <FiPlus /> Add Contact
                </button>
                <button className="btn btn-secondary" onClick={() => document.getElementById("csv-file-input-empty").click()}>
                  <FiUpload /> Import CSV
                </button>
                <input
                  type="file"
                  id="csv-file-input-empty"
                  accept=".csv"
                  style={{ display: "none" }}
                  onChange={handleImportCSV}
                />
              </div>
            )}
          </div>
        ) : (
          <>
            <div className="table-responsive">
              <table className="table">
                <thead>
                  <tr>
                    <th>Name</th>
                    <th>Title</th>
                    <th>Email</th>
                    <th>Phone</th>
                    <th className="text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {contacts.map((contact) => {
                    const primaryEmail = contact.emailAddresses?.[0];
                    const primaryPhone = contact.phoneNumbers?.[0];

                    return (
                      <tr key={contact.id}>
                        <td>
                          <Link to={`/contacts/${contact.id}`} className="contact-link-name">
                            {contact.firstName} {contact.lastName}
                          </Link>
                        </td>
                        <td>{contact.title || <span className="empty-text">—</span>}</td>
                        <td>
                          {primaryEmail ? (
                            <div className="flex-col-cell">
                              <span>{primaryEmail.email}</span>
                              <span className="label-badge">{primaryEmail.label}</span>
                            </div>
                          ) : (
                            <span className="empty-text">—</span>
                          )}
                        </td>
                        <td>
                          {primaryPhone ? (
                            <div className="flex-col-cell">
                              <span>{primaryPhone.number}</span>
                              <span className="label-badge">{primaryPhone.label}</span>
                            </div>
                          ) : (
                            <span className="empty-text">—</span>
                          )}
                        </td>
                        <td className="text-right">
                          <div className="table-actions">
                            <Link
                              to={`/contacts/${contact.id}`}
                              className="btn-action btn-action-view"
                              title="View details"
                            >
                              <FiEye />
                            </Link>
                            <button
                              onClick={() => handleEditClick(contact)}
                              className="btn-action btn-action-edit"
                              title="Edit contact"
                            >
                              <FiEdit2 />
                            </button>
                            <button
                              onClick={() => handleDeleteClick(contact)}
                              className="btn-action btn-action-delete"
                              title="Delete contact"
                            >
                              <FiTrash2 />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="pagination">
                <button
                  className="page-nav-btn"
                  onClick={() => setPage((p) => Math.max(0, p - 1))}
                  disabled={page === 0}
                >
                  <FiChevronLeft />
                </button>
                {renderPageNumbers()}
                <button
                  className="page-nav-btn"
                  onClick={() => setPage((p) => Math.min(totalPages - 1, p + 1))}
                  disabled={page === totalPages - 1}
                >
                  <FiChevronRight />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Modals */}
      <ContactFormModal
        isOpen={isFormOpen}
        onClose={() => setIsFormOpen(false)}
        contact={selectedContact}
        onSuccess={fetchContacts}
      />
      <DeleteConfirmModal
        isOpen={isDeleteOpen}
        onClose={() => setIsDeleteOpen(false)}
        contact={selectedContact}
        onSuccess={fetchContacts}
      />
    </>
  );
}
