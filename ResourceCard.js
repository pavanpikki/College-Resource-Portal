import React from 'react';
import { Link } from 'react-router-dom';
import './ResourceCard.css';

const ResourceCard = ({ resource }) => {
  const { _id, title, description, subject, semester, uploadedBy, uploadDate } = resource;

  // Function to format the date nicely
  const formattedDate = new Date(uploadDate).toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });

  return (
    <div className="resource-card">
      <div className="resource-card-header">
        <h3 className="resource-title"><Link to={`/resources/${_id}`}>{title}</Link></h3>
        <span className="resource-subject-badge">{subject}</span>
      </div>
      <p className="resource-description">{description}</p>
      <div className="resource-card-footer">
        <span>Semester: {semester}</span>
        <span>Uploaded: {formattedDate}</span>
      </div>
    </div>
  );
};

export default ResourceCard;