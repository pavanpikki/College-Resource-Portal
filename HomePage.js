import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';

// Import the CSS file for styling
import './HomePage.css'; 
import api from './api';
import Spinner from './Spinner';

const HomePage = () => {
  const [searchTerm, setSearchTerm] = useState('');
  const [featuredResources, setFeaturedResources] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [showBackToTop, setShowBackToTop] = useState(false);
  const navigate = useNavigate();

  const handleSearch = (e) => {
    e.preventDefault();
    if (searchTerm.trim()) {
      // Navigate to a search results page with the search term as a query parameter
      navigate(`/search?q=${encodeURIComponent(searchTerm.trim())}`);
    }
  };

  useEffect(() => {
    // This function fetches data from a real backend endpoint.
    const fetchFeaturedResources = async () => {
      setError(null); // Clear previous errors
      setIsLoading(true);

      try {
        const response = await api.get('/resources/featured');
        setFeaturedResources(response.data);
      } catch (err) {
        setError(err.message || 'Could not fetch resources. Please try again later.');
      } finally {
        setIsLoading(false);
      }
    };

    fetchFeaturedResources();
  }, []); // The empty dependency array ensures this effect runs only once when the component mounts.

  // Effect for handling the back-to-top button visibility
  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 300) {
        setShowBackToTop(true);
      } else {
        setShowBackToTop(false);
      }
    };

    window.addEventListener('scroll', handleScroll);

    // Cleanup function to remove the event listener
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderFeaturedResources = () => {
    if (isLoading) return <Spinner />;
    if (error) return <div className="error-message">{error}</div>;
    return featuredResources.map(resource => (
      <div key={resource._id} className="featured-item">
        <Link to={`/resources/${resource._id}`} className="featured-link">{resource.title}</Link>
      </div>
    ));
  };

  return (
    <div className="homepage-container">
      <header className="homepage-header">
        <h1>Welcome to the College Resource Portal</h1>
        <p>Your one-stop destination for all academic resources.</p>
      </header>

      <main>
        <section className="search-section">
          <form onSubmit={handleSearch} className="search-form">
            <input
              type="text"
              placeholder="Search for notes, papers, books..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="search-bar"
            />
            <button type="submit" className="search-button">Search</button>
          </form>
        </section>

        <section className="categories-section">
          <h2>Browse by Category</h2>
          <div className="categories-grid">
            <CategoryCard to="/notes" title="Notes" description="Find lecture notes for various subjects." />
            <CategoryCard to="/question-papers" title="Question Papers" description="Previous years' question papers." />
            <CategoryCard to="/ebooks" title="E-Books" description="Textbooks and reference books." />
            <CategoryCard to="/syllabus" title="Syllabus" description="Course syllabus for all departments." />
          </div>
        </section>

        <section className="featured-section">
          <h2>Featured Resources</h2>
          <div className="featured-items">
            {renderFeaturedResources()}
          </div>
        </section>
      </main>

      {showBackToTop && (
        <button onClick={scrollToTop} className="back-to-top-btn">
          ↑ Top
        </button>
      )}
    </div>
  );
};

const CategoryCard = ({ to, title, description }) => (
  <Link to={to} className="category-card">
    <h3>{title}</h3>
    <p>{description}</p>
  </Link>
);

export default HomePage;