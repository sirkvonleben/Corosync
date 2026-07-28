// frontend-snc/src/hooks/useCoroEvents.ts

import { useCoroContext } from '../context/CoroContext';

export const useCoroEvents = () => {
  const { state, dispatch } = useCoroContext();

  const deleteEvent = (id: string) => {
    dispatch({ type: 'DELETE_EVENT', payload: id });
  };

  return {
    events: state.events,
    deleteEvent,
  };
};