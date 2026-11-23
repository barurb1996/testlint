# TODO(JIRA-5): flaky, tracked
@skip
Feature: Login

  Background:
    Given the app is open

  Scenario: complete
    Given a user "bob"
    When he logs in
    Then he sees home

  @wip # waiting for backend v2
  Scenario: skipped with reason
    Given a user "alice"
    Then she sees home

  Scenario: waits for a condition
    When I wait until the spinner disappears
    Then it is fine

  Scenario: different steps
    Given a user "carol"
    Then she sees home

  Scenario Outline: examples differ
    Given a user "<name>"
    Then he sees home

    Examples:
      | name |
      | a    |

  Scenario Outline: examples differ, same steps
    Given a user "<name>"
    Then he sees home

    Examples:
      | name |
      | b    |

  Scenario: doc string one
    Given a request
      """
      {"a": 1}
      """
    Then it is fine

  Scenario: doc string two
    Given a request
      """
      {"a": 2}
      """
    Then it is fine

  Scenario: table one
    Given these users
      | bob   |
    Then it is fine

  Scenario: table two
    Given these users
      | alice |
    Then it is fine
