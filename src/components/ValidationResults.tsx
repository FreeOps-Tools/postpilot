import { PlatformValidation } from '../types';
import { PLATFORMS } from '../constants/platforms';

interface ValidationResultsProps {
  validations: PlatformValidation[];
}

export default function ValidationResults({ validations }: ValidationResultsProps) {
  if (!validations.length) return null;

  return (
    <div className="validation-results">
      {validations.map((validation) => {
        const platform = PLATFORMS[validation.platform];
        const hasWarnings = validation.warnings.length > 0;

        return (
          <div className="validation-item" key={validation.platform}>
            <span className="validation-icon">{platform.icon}</span>
            <div className="validation-copy">
              <strong>{platform.name}</strong>
              <span className={validation.isValid ? (hasWarnings ? 'validation-warning' : 'validation-good') : 'validation-bad'}>
                {validation.isValid ? (hasWarnings ? 'Review needed' : 'Ready') : 'Needs attention'}
              </span>
              {validation.errors.map((error) => <p className="validation-detail error-detail" key={error}>{error}</p>)}
              {validation.warnings.map((warning) => <p className="validation-detail" key={warning}>{warning}</p>)}
            </div>
            <span className={`validation-indicator ${validation.isValid ? (hasWarnings ? 'indicator-warning' : 'indicator-good') : 'indicator-bad'}`} aria-hidden="true">
              {validation.isValid ? (hasWarnings ? '!' : '✓') : '!'}
            </span>
          </div>
        );
      })}
    </div>
  );
}
