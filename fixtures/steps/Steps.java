public class Steps {
    @Given("a user {string}")
    public void aUser(String name) {}

    @When("^he logs in$")
    public void logsIn() {}

    @Then("he sees {word}")
    public void sees(String what) {}

    @Then("unused step {int}")
    public void unusedJava(int n) {}
}

class LambdaSteps implements En {
    LambdaSteps() {
        Given("a lambda step", () -> {});
    }
}
