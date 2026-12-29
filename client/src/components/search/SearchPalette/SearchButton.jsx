// Header button of the text search, also opened with Cmd+K or Ctrl+K from any page.

import React, { useCallback, useEffect, useState } from 'react';
import classNames from 'classnames';
import { Icon, Menu } from 'semantic-ui-react';

import { Tooltip } from '../../../lib/custom-ui';
import SearchPalette from './SearchPalette';

import styles from './SearchPalette.module.scss';

const SHORTCUT = /Mac|iPhone|iPad/.test(window.navigator.platform) ? '⌘K' : 'Ctrl+K';

// eslint-disable-next-line react/prop-types
const SearchButton = React.memo(({ className }) => {
  const [isOpen, setIsOpen] = useState(false);
  const handleClose = useCallback(() => setIsOpen(false), []);

  useEffect(() => {
    const handleKeyDown = (event) => {
      if (
        (event.metaKey || event.ctrlKey) &&
        !event.shiftKey &&
        !event.altKey &&
        event.key.toLowerCase() === 'k' &&
        !event.defaultPrevented &&
        !event.target.isContentEditable
      ) {
        event.preventDefault();
        setIsOpen(true);
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  return (
    <>
      <Tooltip content={`Cerca nei testi (${SHORTCUT})`}>
        <Menu.Item
          as="button"
          type="button"
          aria-label="Cerca nei testi"
          className={classNames(className, styles.button)}
          onClick={() => setIsOpen(true)}
        >
          <Icon fitted name="search" />
        </Menu.Item>
      </Tooltip>
      {isOpen && <SearchPalette onClose={handleClose} />}
    </>
  );
});

export default SearchButton;
