import React from 'react';

const ProfilePage = () => {
  return (
    <div style={{ padding: '20px', textAlign: 'center' }}>
      <h2>Welcome to your Profile!</h2>
      <p>This is a protected page, only visible to authenticated users.</p>
      <p>You can view and manage your personal information and uploaded resources here.</p>
      {/* Add more profile-specific content here */}
    </div>
  );
};

export default ProfilePage;