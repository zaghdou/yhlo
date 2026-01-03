'use client';

import { useState, useEffect } from 'react';
import { Alert, Button, Box, Typography, CircularProgress } from '@mui/material';
import { testApiConnection } from '../config/api';

const ApiStatusChecker = () => {
  const [isConnected, setIsConnected] = useState<boolean | null>(null);
  const [isChecking, setIsChecking] = useState(false);
  const [lastCheck, setLastCheck] = useState<Date | null>(null);

  const checkConnection = async () => {
    setIsChecking(true);
    try {
      const connected = await testApiConnection();
      setIsConnected(connected);
      setLastCheck(new Date());
    } catch (error) {
      setIsConnected(false);
      setLastCheck(new Date());
    } finally {
      setIsChecking(false);
    }
  };

  useEffect(() => {
    checkConnection();
  }, []);

  const getStatusColor = () => {
    if (isConnected === null) return 'info';
    return isConnected ? 'success' : 'error';
  };

  const getStatusMessage = () => {
    if (isConnected === null) return 'Checking connection...';
    return isConnected 
      ? 'Backend server is connected and running' 
      : 'Cannot connect to backend server. Please check if the server is running on port 5000.';
  };

  return (
    <Box sx={{ mb: 2 }}>
      <Alert 
        severity={getStatusColor() as any}
        action={
          <Button 
            color="inherit" 
            size="small" 
            onClick={checkConnection}
            disabled={isChecking}
          >
            {isChecking ? <CircularProgress size={16} /> : 'Retry'}
          </Button>
        }
      >
        <Typography variant="body2">
          {getStatusMessage()}
        </Typography>
        {lastCheck && (
          <Typography variant="caption" display="block">
            Last checked: {lastCheck.toLocaleTimeString()}
          </Typography>
        )}
      </Alert>
    </Box>
  );
};

export default ApiStatusChecker; 