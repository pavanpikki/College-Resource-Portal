import React, { useState, useEffect, useCallback } from 'react';
import ResourceCard from '../../ResourceCard';
import api from '../../api'; // Import the new api instance
import Spinner from '../../Spinner';
import './ResourcesPage.css';

const ResourcesPage = () => {
  const [resources, setResources] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    search: '',
    subject: '',
    semester: '',
  });

  useEffect(() => {
    const fetchResources = async () => {
      setIsLoading(true);
      setError(null);
      try {
        // Build query string from filters
        const params = new URLSearchParams();
        if (filters.search) params.append('search', filters.search);
        if (filters.subject) params.append('subject', filters.subject);
        if (filters.semester) params.append('semester', filters.semester);

        const response = await api.get(`/resources?${params.toString()}`);
        // The API returns an object with a 'resources' array
        setResources(response.data.resources || []);
      } catch (err) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    fetchResources();
  }, [filters]); // Re-run the effect when filters change

  const handleFilterChange = (e) => {
    const { name, value } = e.target;
    setFilters(prev => ({ ...prev, [name]: value }));
  };

  const renderContent = () => {
    if (isLoading) return <Spinner />;
    if (error) return <div className="error-message" style={{ textAlign: 'center' }}>{error}</div>;
    if (resources.length === 0) return <p style={{ textAlign: 'center' }}>No resources found.</p>;

    return (
      <div className="resources-list">
        {resources.map(resource => (
          <ResourceCard key={resource._id} resource={resource} />
        ))}
      </div>
    );
  };

  return (
    <div className="resources-page-container">
      <h1>All Resources</h1>
      <div className="filter-bar">
        <input
          type="text"
          name="search"
          placeholder="Search by keyword..."
          onChange={handleFilterChange}
          className="filter-input"
        />
        <input
          type="text"
          name="subject"
          placeholder="Filter by subject..."
          onChange={handleFilterChange}
          className="filter-input"
        />
        <select name="semester" onChange={handleFilterChange} className="filter-select">
          <option value="">All Semesters</option>
          {[...Array(8).keys()].map(i => (
            <option key={i + 1} value={i + 1}>Semester {i + 1}</option>
          ))}
        </select>
      </div>
      <main className="resources-content">{renderContent()}</main>
    </div>
  );
};

export default ResourcesPage;