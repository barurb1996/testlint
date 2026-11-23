Feature: Login

  Background:
    Given the app is open

  Scenario: ok
    Given a user "bob"
    When he logs in
    Then he sees home
    And it is fine
    Given I have 1 cucumber in the big basket
    Given I have 5 cucumbers in the small basket

  Scenario: lambda
    Given a lambda step

  Scenario: undefined
    Given something nobody implemented
    # testlint-disable-next-line undefined-step -- implemented in another module
    Given another remote step

  Scenario Outline: outline
    Given a user "<name>"
    Then it is <state>

    Examples:
      | name | state |
      | bob  | fine  |
