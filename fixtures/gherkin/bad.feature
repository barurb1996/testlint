@skip
Feature: Login

  Background:
    Given the app is open

  Scenario: no outcome
    Given a user "bob"
    When he logs in

  Scenario: waits and selectors
    Given a user "bob"
    When I wait for 5 seconds
    And I click the element with xpath "//div[@id='go']"
    Then he sees home

  @wip
  Scenario: duplicate of the next one
    Given a user "bob"
    Then he sees home

  Scenario: second copy
    Given a user "bob"
    Then he sees home

  Scenario Outline: sleeps from examples
    When I sleep <n> ms
    Then it is fine

    Examples:
      | n |
      | 1 |
