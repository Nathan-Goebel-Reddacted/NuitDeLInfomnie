type FormFeedbackProps = {
  message: string;
  isError: boolean;
};

export function FormFeedback({ message, isError }: FormFeedbackProps) {
  if (!message) {
    return null;
  }

  return (
    <p
      className={`signup-feedback${isError ? ' is-error' : ''}`}
      role={isError ? 'alert' : 'status'}
    >
      {message}
    </p>
  );
}
