import React, { useEffect, useState } from 'react';
import ForgeReconciler, { Text } from '@forge/react';
import { invoke } from '@forge/bridge';

const App = () => {
  const [data, setData] = useState(null);
  useEffect(() => { invoke('ping').then(setData); }, []);
  return <Text>{data ? `Arrivals is connected to ${data.issueKey}` : 'Loading…'}</Text>;
};

ForgeReconciler.render(<React.StrictMode><App /></React.StrictMode>);
