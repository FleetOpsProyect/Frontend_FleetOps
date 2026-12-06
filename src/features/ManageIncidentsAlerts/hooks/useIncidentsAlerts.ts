import { useCallback, useEffect, useState } from 'react';
import { useDebounce } from '../../../shared/hooks/useDebounce';
import type { Incident, NormalizedApiError } from '../../../shared/types/domain';
import { normalizeApiError } from '../../../shared/utils/errorHandler';
import { getIncidentDetail, listIncidents } from '../services/incidentsAlertsService';

export function useIncidentsAlerts() {
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [incidentsTotal, setIncidentsTotal] = useState(0);
  const [incidentsPage, setIncidentsPage] = useState(0);
  const [bySeverity, setBySeverity] = useState({ minor: 0, severe: 0 });
  const [incidentSeverity, setIncidentSeverity] = useState('ALL');
  const [assignmentFilter, setAssignmentFilter] = useState('');
  const debouncedAssignment = useDebounce(assignmentFilter.trim(), 300);
  const [loadingIncidents, setLoadingIncidents] = useState(true);
  const [incidentsError, setIncidentsError] = useState<NormalizedApiError | null>(null);
  const [selectedIncident, setSelectedIncident] = useState<Incident | null>(null);

  const loadIncidents = useCallback(async () => {
    setLoadingIncidents(true);
    setIncidentsError(null);
    try {
      const res = await listIncidents({
        severity: incidentSeverity,
        assignment_id: debouncedAssignment || undefined,
        page: incidentsPage,
        size: 15,
      });
      setIncidents(res.items);
      setIncidentsTotal(res.total);
      setBySeverity(res.bySeverity);
    } catch (err) {
      setIncidentsError(normalizeApiError(err));
    } finally {
      setLoadingIncidents(false);
    }
  }, [incidentSeverity, debouncedAssignment, incidentsPage]);

  useEffect(() => {
    loadIncidents();
  }, [loadIncidents]);

  const inspectIncident = async (item: Incident) => {
    setSelectedIncident(item);
    try {
      const fresh = await getIncidentDetail(item.incident_id);
      setSelectedIncident(fresh);
    } catch {
      // Mantiene datos existentes
    }
  };

  return {
    incidents,
    incidentsTotal,
    incidentsPage,
    setIncidentsPage,
    bySeverity,
    incidentSeverity,
    setIncidentSeverity: (v: string) => {
      setIncidentSeverity(v);
      setIncidentsPage(0);
    },
    assignmentFilter,
    setAssignmentFilter: (v: string) => {
      setAssignmentFilter(v);
      setIncidentsPage(0);
    },
    loadingIncidents,
    incidentsError,
    loadIncidents,
    selectedIncident,
    setSelectedIncident,
    inspectIncident,
  };
}
