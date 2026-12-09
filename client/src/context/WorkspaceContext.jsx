import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';
import { useAuth } from './AuthContext';

const WorkspaceContext = createContext(null);

export const WorkspaceProvider = ({ children }) => {
  const { user } = useAuth();
  const [workspaces, setWorkspaces] = useState([]);
  const [activeWorkspace, setActiveWorkspace] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchWorkspaces = useCallback(async () => {
    if (!user) {
      setWorkspaces([]);
      setActiveWorkspace(null);
      setMembers([]);
      return;
    }
    setLoading(true);
    try {
      const { data } = await api.get('/workspaces');
      setWorkspaces(data.workspaces);
      const savedId = localStorage.getItem('collabflow_workspace_id');
      const match =
        data.workspaces.find((w) => w._id === savedId) || data.workspaces[0] || null;
      setActiveWorkspace(match);
      if (match) {
        localStorage.setItem('collabflow_workspace_id', match._id);
      }
    } catch {
      setWorkspaces([]);
    } finally {
      setLoading(false);
    }
  }, [user]);

  const fetchMembers = useCallback(async (workspaceId) => {
    if (!workspaceId) return;
    try {
      const { data } = await api.get(`/workspaces/${workspaceId}`);
      setMembers(data.members);
      setActiveWorkspace(data.workspace);
    } catch {
      setMembers([]);
    }
  }, []);

  useEffect(() => {
    fetchWorkspaces();
  }, [fetchWorkspaces]);

  useEffect(() => {
    if (activeWorkspace?._id) {
      fetchMembers(activeWorkspace._id);
    }
  }, [activeWorkspace?._id, fetchMembers]);

  const selectWorkspace = (ws) => {
    setActiveWorkspace(ws);
    if (ws?._id) {
      localStorage.setItem('collabflow_workspace_id', ws._id);
    }
  };

  return (
    <WorkspaceContext.Provider
      value={{
        workspaces,
        activeWorkspace,
        members,
        loading,
        selectWorkspace,
        fetchWorkspaces,
        fetchMembers,
      }}
    >
      {children}
    </WorkspaceContext.Provider>
  );
};

export const useWorkspace = () => useContext(WorkspaceContext);
