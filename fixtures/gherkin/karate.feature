@ignore
Feature: karate helper

  Scenario: call-only
    * def x = 1
    * match x == 1
    * eval java.lang.Thread.sleep(5000)

  Scenario: call-only
    * def x = 1
    * match x == 1
    * eval java.lang.Thread.sleep(5000)
