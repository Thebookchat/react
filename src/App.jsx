import { useEffect, useMemo, useState } from 'react';
import { useDispatch, useSelector } from 'react-redux';
import './App.css';
import {
  fetchEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  addActivity,
  updateActivity,
  deleteActivity,
} from './controllers/eventController';

const defaultEvent = {
  title: '',
  date: '',
  location: '',
  activities: [{ title: '', description: '' }],
};

const emptyActivity = { title: '', description: '' };
const flowStages = [
  { name: 'Props', help: 'Input values coming into the component.' },
  { name: 'State', help: 'React state storing the form, selection, and user role.' },
  { name: 'Hook', help: 'React hook context that triggers requests and effect behavior.' },
  { name: 'Fetch', help: 'Network request details sent from the frontend.' },
  { name: 'Controller', help: 'API route/controller receiving the request.' },
  { name: 'Policy/Auth', help: 'Authorization check that allows or rejects the operation.' },
  { name: 'Service', help: 'Business service that processes the request.' },
  { name: 'DAO/ORM', help: 'DAO or ORM composes SQL and parameters for persistence.' },
  { name: 'SQLite', help: 'The final database record or SQL result.' },
];

function App() {
  const dispatch = useDispatch();
  const { items: events, status, error } = useSelector((state) => state.events);
  const [userRole, setUserRole] = useState('organizer');
  const [eventForm, setEventForm] = useState(defaultEvent);
  const [selectedEventId, setSelectedEventId] = useState(null);
  const [editEventForm, setEditEventForm] = useState({ title: '', date: '', location: '' });
  const [activityForm, setActivityForm] = useState(emptyActivity);
  const [activityEditId, setActivityEditId] = useState(null);
  const [activityEditForm, setActivityEditForm] = useState(emptyActivity);
  const [flowAction, setFlowAction] = useState('Idle');
  const [flowTrace, setFlowTrace] = useState([]);
  const [flowError, setFlowError] = useState(null);
  const [flowCollapsed, setFlowCollapsed] = useState(false);
  const [selectedStage, setSelectedStage] = useState(null);
  const [lastPayload, setLastPayload] = useState(null);
  const [stagePayloads, setStagePayloads] = useState({});

  useEffect(() => {
    fetchEvents(dispatch, userRole);
  }, [dispatch, userRole]);

  const selectedEvent = useMemo(
    () => events.find((event) => event.id === selectedEventId) || null,
    [events, selectedEventId]
  );

  useEffect(() => {
    if (selectedEvent) {
      setEditEventForm({
        title: selectedEvent.title,
        date: selectedEvent.date,
        location: selectedEvent.location,
      });
    } else {
      setEditEventForm({ title: '', date: '', location: '' });
      setActivityEditId(null);
      setActivityEditForm(emptyActivity);
    }
  }, [selectedEvent]);

  const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const logFlowStep = async (step, detail) => {
    setFlowTrace((prev) => [...prev, { step, detail }]);
    await sleep(80);
  };

  const runAction = async (name, action, context = {}) => {
    setFlowAction(name);
    setFlowTrace([]);
    setFlowError(null);
    setLastPayload(null);
    setSelectedStage(null);

    const payloads = {
      Props: context.props || null,
      State: context.state || null,
      Hook: context.hook || null,
      Fetch: context.fetch || null,
      Controller: context.controller || null,
      'Policy/Auth': context.auth || null,
      Service: context.service || null,
      'DAO/ORM': null,
      SQLite: null,
    };

    setStagePayloads(payloads);

    try {
      await logFlowStep('Props', `Props values passed into ${name}`);
      await logFlowStep('State', 'State values are collected from React state');
      await logFlowStep('Hook', 'Hook context resolves event lifecycle');
      await logFlowStep('Fetch', 'Network request is dispatched');
      await logFlowStep('Controller', 'Request reaches the API controller');
      await logFlowStep('Policy/Auth', 'Authorization is validated');
      await logFlowStep('Service', 'Business service handles the request');
      await logFlowStep('DAO/ORM', 'DAO or ORM composes SQL and parameters');
      await logFlowStep('SQLite', 'Database returns the final row payload');
      const result = await action();
      const daoPayload = result?.sql ? { sql: result.sql, params: result.params } : null;
      const sqlitePayload = result?.data ?? result;
      const finalPayloads = {
        ...payloads,
        'DAO/ORM': daoPayload,
        SQLite: sqlitePayload,
      };
      setStagePayloads(finalPayloads);
      setLastPayload(result ?? null);
      await logFlowStep('Props', 'Completed');
      return result;
    } catch (err) {
      const message = err?.message || 'Unexpected error';
      setFlowError(message);
      await logFlowStep('SQLite', `Operation failed: ${message}`);
      throw err;
    }
  };

  const handleEventFormChange = (field) => (event) => {
    setEventForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleNewEventActivityChange = (index, field) => (event) => {
    setEventForm((prev) => {
      const activities = prev.activities.map((activity, idx) =>
        idx === index ? { ...activity, [field]: event.target.value } : activity
      );
      return { ...prev, activities };
    });
  };

  const handleEditEventChange = (field) => (event) => {
    setEditEventForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const renderPayloadDisplay = (payload) => {
    if (payload == null) {
      return <p className="muted">No payload available for this stage yet.</p>;
    }

    const detail = payload.detail ?? null;
    const stagePayload = payload.payload ?? payload;

    return (
      <div className="payload-display">
        {detail && (
          <section className="payload-section">
            <strong>Stage detail</strong>
            <pre>{String(detail)}</pre>
          </section>
        )}
        <section className="payload-section">
          <strong>Stage payload</strong>
          <pre>{JSON.stringify(stagePayload, null, 2)}</pre>
        </section>
      </div>
    );
  };

  const handleActivityChange = (field) => (event) => {
    setActivityForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const handleActivityEditChange = (field) => (event) => {
    setActivityEditForm((prev) => ({ ...prev, [field]: event.target.value }));
  };

  const addActivityField = () => {
    setEventForm((prev) => ({
      ...prev,
      activities: [...prev.activities, { title: '', description: '' }],
    }));
  };

  const createEventSubmit = async (e) => {
    e.preventDefault();
    const result = await runAction(
      'Create event',
      async () => {
        const action = await createEvent(dispatch, eventForm, userRole);
        const payload = action.payload?.data ?? action.payload ?? action;
        if (payload?.id) {
          setSelectedEventId(payload.id);
        }
        setEventForm(defaultEvent);
        return action.payload ?? action;
      },
      {
        props: { event: eventForm },
        state: {
          eventForm,
          userRole,
          selectedEventId,
          editEventForm,
          activityForm,
          activityEditId,
        },
        hook: { useEffect: 'fetchEvents on mount', useState: ['eventForm', 'userRole'] },
        fetch: { url: '/api/events', method: 'POST', body: eventForm },
        controller: { route: '/api/events', method: 'POST' },
        auth: { userRole },
        service: { operation: 'createEvent', input: eventForm },
      }
    );
    return result;
  };

  const updateSelectedEvent = async (e) => {
    e.preventDefault();
    if (!selectedEvent) return;
    await runAction(
      'Update event',
      async () => {
        const action = await updateEvent(dispatch, { event: { ...selectedEvent, ...editEventForm }, userRole });
        return action.payload ?? action;
      },
      {
        props: { eventId: selectedEvent.id, updates: editEventForm },
        state: {
          selectedEvent,
          editEventForm,
          userRole,
        },
        hook: { useEffect: 'selectedEvent sync', useState: ['editEventForm'] },
        fetch: { url: `/api/events/${selectedEvent.id}`, method: 'PUT', body: editEventForm },
        controller: { route: `/api/events/${selectedEvent.id}`, method: 'PUT' },
        auth: { userRole },
        service: { operation: 'updateEvent', body: editEventForm },
      }
    );
  };

  const deleteSelectedEvent = async () => {
    if (!selectedEvent) return;
    await runAction(
      'Delete event',
      async () => {
        const action = await deleteEvent(dispatch, selectedEvent.id, userRole);
        setSelectedEventId(null);
        return action.payload ?? action;
      },
      {
        props: { eventId: selectedEvent.id },
        state: { selectedEventId, userRole },
        hook: { useEffect: 'none', useState: ['selectedEventId'] },
        fetch: { url: `/api/events/${selectedEvent.id}`, method: 'DELETE' },
        controller: { route: `/api/events/${selectedEvent.id}`, method: 'DELETE' },
        auth: { userRole },
        service: { operation: 'deleteEvent', eventId: selectedEvent.id },
      }
    );
  };

  const addActivitySubmit = async (e) => {
    e.preventDefault();
    if (!selectedEvent) return;

    if (activityEditId) {
      await runAction(
        'Update activity',
        async () => {
          const action = await updateActivity(dispatch, {
            eventId: selectedEvent.id,
            activity: { id: activityEditId, ...activityEditForm },
            userRole,
          });
          setActivityEditId(null);
          setActivityEditForm(emptyActivity);
          return action.payload ?? action;
        },
        {
          props: { eventId: selectedEvent.id, activityId: activityEditId, updates: activityEditForm },
          state: { selectedEvent, activityEditForm, userRole },
          hook: { useEffect: 'selectedEvent sync', useState: ['activityEditForm'] },
          fetch: { url: `/api/events/${selectedEvent.id}/activities/${activityEditId}`, method: 'PUT', body: activityEditForm },
          controller: { route: `/api/events/${selectedEvent.id}/activities/${activityEditId}`, method: 'PUT' },
          auth: { userRole },
          service: { operation: 'updateActivity', body: activityEditForm },
        }
      );
    } else {
      await runAction(
        'Add activity',
        async () => {
          const action = await addActivity(dispatch, selectedEvent.id, activityForm, userRole);
          setActivityForm(emptyActivity);
          return action.payload ?? action;
        },
        {
          props: { eventId: selectedEvent.id, activity: activityForm },
          state: { selectedEvent, activityForm, userRole },
          hook: { useEffect: 'selectedEvent sync', useState: ['activityForm'] },
          fetch: { url: `/api/events/${selectedEvent.id}/activities`, method: 'POST', body: activityForm },
          controller: { route: `/api/events/${selectedEvent.id}/activities`, method: 'POST' },
          auth: { userRole },
          service: { operation: 'addActivity', body: activityForm },
        }
      );
    }
  };

  const startActivityEdit = (activity) => {
    setActivityEditId(activity.id);
    setActivityEditForm({ title: activity.title, description: activity.description });
    setActivityForm(emptyActivity);
  };

  const cancelActivityEdit = () => {
    setActivityEditId(null);
    setActivityEditForm(emptyActivity);
  };

  const deleteActivityItem = async (activityId) => {
    if (!selectedEvent) return;
    await runAction(
      'Delete activity',
      async () => {
        const action = await deleteActivity(dispatch, {
          eventId: selectedEvent.id,
          activityId,
          userRole,
        });
        setActivityEditId(null);
        setActivityEditForm(emptyActivity);
        return action.payload ?? action;
      },
      {
        props: { eventId: selectedEvent.id, activityId },
        state: { selectedEvent, userRole },
        hook: { useEffect: 'selectedEvent sync', useState: ['selectedEvent'] },
        fetch: { url: `/api/events/${selectedEvent.id}/activities/${activityId}`, method: 'DELETE' },
        controller: { route: `/api/events/${selectedEvent.id}/activities/${activityId}`, method: 'DELETE' },
        auth: { userRole },
        service: { operation: 'deleteActivity', activityId },
      }
    );
  };

  return (
    <div className="App-container">
      <header className="hero">
        <h1>Events with Nested Activities</h1>
        <p>Layered RTK demo: controller, policy, service, data.</p>
      </header>

      <section className="flow-panel sticky">
        <div className="flow-header">
          <div>
            <h2>Live data flow</h2>
            <p>Trace the request path from UI to SQLite.</p>
          </div>
          <div className="flow-controls">
            <button type="button" className="secondary-button compact" onClick={() => setFlowCollapsed((prev) => !prev)}>
              {flowCollapsed ? 'Expand' : 'Collapse'}
            </button>
            <div className="flow-badge">Action: {flowAction}</div>
          </div>
        </div>

        {!flowCollapsed && (
          <>
            <div className="flow-progress-track" aria-label="request progress">
              <div className="flow-progress-fill" style={{ width: `${flowTrace.length === 0 ? 0 : Math.min(100, Math.round((flowTrace.length / flowStages.length) * 100))}%` }} />
            </div>

            <div className="flow-diagram">
              {flowStages.map((step) => {
                const isActive = flowTrace.some((entry) => entry.step === step.name);
                const isSelected = selectedStage === step.name;
                return (
                  <button
                    key={step.name}
                    type="button"
                    className={`flow-step ${isActive ? 'active' : ''} ${isSelected ? 'selected' : ''}`}
                    onClick={() => setSelectedStage(step.name)}>
                    <div className="flow-step-heading">
                      <strong>{step.name}</strong>
                      <span className="help-icon" title={step.help}>?</span>
                    </div>
                  </button>
                );
              })}
            </div>

            <div className="flow-detail-panel">
              {selectedStage ? (
                <>
                  <div className="flow-detail-header">
                    <strong>{selectedStage}</strong>
                    <span>{flowStages.find((step) => step.name === selectedStage)?.help}</span>
                  </div>
                  <div className="flow-detail-body">
                    <div>
                      <strong>Stage payload</strong>
                      {renderPayloadDisplay({
                        detail: flowTrace.find((entry) => entry.step === selectedStage)?.detail,
                        payload: stagePayloads[selectedStage],
                      })}
                    </div>
                  </div>
                </>
              ) : (
                <p className="muted">Click a stage to inspect its payload and help text.</p>
              )}
              {flowError && <p className="error">{flowError}</p>}
            </div>
          </>
        )}
      </section>

      <section className="role-switcher">
        <label>
          User role:
          <select value={userRole} onChange={(e) => setUserRole(e.target.value)}>
            <option value="organizer">Organizer</option>
            <option value="viewer">Viewer</option>
          </select>
        </label>
      </section>

      <section className="layout-grid">
        <div className="card">
          <h2>Create event</h2>
          <form onSubmit={createEventSubmit}>
            <label>
              Title
              <input value={eventForm.title} onChange={handleEventFormChange('title')} />
            </label>
            <label>
              Date
              <input type="date" value={eventForm.date} onChange={handleEventFormChange('date')} />
            </label>
            <label>
              Location
              <input value={eventForm.location} onChange={handleEventFormChange('location')} />
            </label>
            <div className="activities-section">
              <h3>Activities</h3>
              {eventForm.activities.map((activity, index) => (
                <div className="activity-row" key={index}>
                  <input
                    placeholder="Activity title"
                    value={activity.title}
                    onChange={handleNewEventActivityChange(index, 'title')}
                  />
                  <input
                    placeholder="Description"
                    value={activity.description}
                    onChange={handleNewEventActivityChange(index, 'description')}
                  />
                </div>
              ))}
              <button type="button" className="secondary-button" onClick={addActivityField}>
                Add activity field
              </button>
            </div>
            <button type="submit" className="primary-button">
              Save event
            </button>
          </form>
        </div>

        <div className="card events-card">
          <div className="events-header">
            <h2>Events</h2>
            <span>{events.length} items</span>
          </div>
          {status === 'loading' && <p>Loading events…</p>}
          {status === 'failed' && <p className="error">{error}</p>}
          {events.length === 0 && <p>No events created yet.</p>}
          {events.map((event) => (
            <div className="event-item" key={event.id}>
              <div className="event-item-header">
                <button className="link-button" onClick={() => setSelectedEventId(event.id)}>
                  {event.title || 'Untitled event'}
                </button>
                <button className="tiny-button" onClick={() => setSelectedEventId(event.id)}>
                  Select
                </button>
              </div>
              <div className="event-meta">
                <span>{event.date}</span>
                <span>{event.location}</span>
              </div>
              <ul>
                {event.activities.map((activity) => (
                  <li key={activity.id}>
                    <strong>{activity.title}</strong>: {activity.description}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {selectedEvent && (
        <section className="layout-grid selected-panel">
          <div className="card">
            <h2>Edit event</h2>
            <form onSubmit={updateSelectedEvent}>
              <label>
                Title
                <input value={editEventForm.title} onChange={handleEditEventChange('title')} />
              </label>
              <label>
                Date
                <input type="date" value={editEventForm.date} onChange={handleEditEventChange('date')} />
              </label>
              <label>
                Location
                <input value={editEventForm.location} onChange={handleEditEventChange('location')} />
              </label>
              <div className="selected-actions">
                <button type="submit" className="primary-button">
                  Save event changes
                </button>
                <button type="button" className="secondary-button" onClick={deleteSelectedEvent}>
                  Delete event
                </button>
              </div>
            </form>
          </div>

          <div className="card activity-panel">
            <h2>Manage activities for {selectedEvent.title}</h2>
            <form onSubmit={addActivitySubmit}>
              <label>
                Title
                <input
                  placeholder="Activity title"
                  value={activityEditId ? activityEditForm.title : activityForm.title}
                  onChange={activityEditId ? handleActivityEditChange('title') : handleActivityChange('title')}
                />
              </label>
              <label>
                Description
                <input
                  placeholder="Activity description"
                  value={activityEditId ? activityEditForm.description : activityForm.description}
                  onChange={activityEditId ? handleActivityEditChange('description') : handleActivityChange('description')}
                />
              </label>
              <div className="selected-actions">
                <button type="submit" className="primary-button">
                  {activityEditId ? 'Update activity' : 'Add activity'}
                </button>
                {activityEditId && (
                  <button type="button" className="secondary-button" onClick={cancelActivityEdit}>
                    Cancel edit
                  </button>
                )}
              </div>
            </form>

            <div className="activity-list">
              <h3>Activities</h3>
              {selectedEvent.activities.length === 0 && <p>No activities yet.</p>}
              {selectedEvent.activities.map((activity) => (
                <div className="activity-entry" key={activity.id}>
                  <div>
                    <strong>{activity.title}</strong>
                    <p>{activity.description}</p>
                  </div>
                  <div className="activity-actions">
                    <button className="tiny-button" onClick={() => startActivityEdit(activity)}>
                      Edit
                    </button>
                    <button className="tiny-button danger" onClick={() => deleteActivityItem(activity.id)}>
                      Delete
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
    </div>
  );
}

export default App;
