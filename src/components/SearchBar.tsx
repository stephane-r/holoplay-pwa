import {
  CloseButton,
  Flex,
  Kbd,
  TextInput,
  useMantineTheme,
} from "@mantine/core";
import { useForm } from "@mantine/form";
import { useMediaQuery, useOs } from "@mantine/hooks";
import { IconSearch } from "@tabler/icons-react";
import { memo, useEffect, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { useLocation } from "react-router-dom";

import { useSearchValues, useSetSearchValues } from "../providers/Search";
import { database } from "../services/database";
import { Form } from "./Form";
import classes from "./SearchBar.module.css";
import { SearcHistoryMenu } from "./SearchHistoryMenu";

export const SearchBar = memo(() => {
  const setSearchValues = useSetSearchValues();
  const searchValues = useSearchValues();
  const inputRef = useRef<null | HTMLInputElement>(null);
  const os = useOs();
  const theme = useMantineTheme();
  const isLg = useMediaQuery(`(min-width: ${theme.breakpoints.lg})`);
  const { t } = useTranslation();
  const [menuOpened, setMenuOpened] = useState(false);

  const onSearchPage = useLocation().pathname === "/search";
  // The empty search page already shows them.
  const showsRecentSearches = onSearchPage && !searchValues.q;

  const isMacos = os === "macos";

  const form = useForm({
    initialValues: { q: searchValues.q },
    validate: {
      q: (value) => value.length === 0,
    },
  });

  // `initialValues` only applies on mount — when the query changes from
  // outside this input (e.g. clicking a genre tile on the dashboard, which
  // navigates here with a new `q`), the form's own value never picked it
  // up, leaving the input showing empty despite a search having happened.
  useEffect(() => {
    form.setFieldValue("q", searchValues.q);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchValues.q]);

  const handleSubmit = (values: { q: string }) => {
    inputRef.current?.blur();
    setSearchValues({
      ...searchValues,
      q: values.q,
    });
    database.addSearchTerm(values.q);
  };

  // Back to the suggestions, on the search page.
  const handleClear = () => {
    form.setFieldValue("q", "");
    inputRef.current?.focus();
    if (onSearchPage && searchValues.q) {
      setSearchValues({ ...searchValues, q: "" });
    }
  };

  const handleSelect = (value: string) => {
    form.setFieldValue("q", value);
    handleSubmit({ q: value });
  };

  return (
    <Flex align="center" gap={16} className={classes.container}>
      <Form
        label="Search bar form"
        className={classes.form}
        onSubmit={form.onSubmit((values) => handleSubmit(values))}
      >
        <SearcHistoryMenu
          opened={menuOpened && !showsRecentSearches}
          onSelect={handleSelect}
        >
          <div
            onFocusCapture={() => setMenuOpened(true)}
            onBlurCapture={() => setMenuOpened(false)}
          >
            <TextInput
              id="js-search-bar-input"
              ref={inputRef}
              leftSection={<IconSearch size={18} stroke={1.5} />}
              placeholder={t("search.bar.placeholder") as string}
              radius="xl"
              size="md"
              {...form.getInputProps("q")}
              autoComplete="off"
              rightSectionWidth={form.values.q ? 44 : isMacos ? 63 : 83}
              rightSection={
                form.values.q ? (
                  <CloseButton
                    radius="xl"
                    aria-label={t("search.bar.clear")}
                    // Keeps the focus in the field.
                    onMouseDown={(event) => event.preventDefault()}
                    onClick={handleClear}
                  />
                ) : isLg ? (
                  <Kbd className={classes.kbd}>
                    {isMacos ? "⌘" : "CTRL"} + K
                  </Kbd>
                ) : undefined
              }
            />
          </div>
        </SearcHistoryMenu>
        <button type="submit" style={{ display: "none" }} />
      </Form>
    </Flex>
  );
});
