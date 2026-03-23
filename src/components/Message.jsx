import Alert from './ui/Alert.jsx';

/**
 * Inline success or error message. Optional onClose for dismiss.
 */
export default function Message({ type = 'error', children, onClose }) {
  return (
    <Alert type={type} onClose={onClose}>
      {children}
    </Alert>
  );
}
